import { config } from 'dotenv';
import { randomUUID, sign } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { canonical, digest, newSigner } from '../packages/core/src/index.ts';
import { issueCustomerQuote } from '../packages/core/src/customer-quote.ts';
import { storeCustomerQuoteInTransaction } from '../packages/core/src/customer-quote-store.ts';
import { databaseConfigState } from '../packages/core/src/database-config.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database required.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 1 });
  const client = await pool.connect();
  await client.query('BEGIN');
  try {
    const providerSigner = newSigner();
    const quoteSigner = newSigner();
    const specId = randomUUID();
    const jobSpecHash = digest(`synthetic-spec-${specId}`);
    await client.query(`INSERT INTO job_specs (id, repository, commit_sha, runtime_image_digest, profile_id, selector, normalized_parameters, spec_hash)
      VALUES ($1, 'synthetic/repo', $2, $3, 'node-builtin-test-v1', 'synthetic.test.ts', '{}'::jsonb, $4)`,
      [specId, 'a'.repeat(40), digest('synthetic-image'), jobSpecHash]);
    const policyResult = await client.query<{ version: string }>(`INSERT INTO policy_versions (rules, actor)
      VALUES ('{}'::jsonb, 'rollback-test') RETURNING version::text`);
    const version = Number(policyResult.rows[0]!.version);
    const now = new Date();
    const providerPayload = {
      schemaVersion: '1.0', providerName: 'verifier.repro.eth', jobSpecHash,
      signerKeyId: providerSigner.keyId, issuedAt: new Date(now.getTime() - 1000).toISOString(),
      expiresAt: new Date(now.getTime() + 180_000).toISOString(), quoteId: randomUUID(),
      affiliation: 'SAME_OPERATOR', network: 'hedera:testnet', asset: '0.0.0',
      payTo: '0.0.12345', priceAtomic: '100',
    };
    const providerQuoteHash = digest(canonical(providerPayload));
    const signedProviderQuote = { payload: providerPayload, payloadHash: providerQuoteHash,
      publicKey: providerSigner.publicKey,
      signature: sign(null, Buffer.concat([Buffer.from('REPRO-PROVIDER-QUOTE-v1\0'), Buffer.from(providerQuoteHash)]), providerSigner.privateKey).toString('base64url') };
    const decision = { signedProviderQuote, providerIdentity: {
      name: 'verifier.repro.eth', publicKey: providerSigner.publicKey, paymentTarget: '0.0.12345', affiliation: 'SAME_OPERATOR' as const,
    }, jobSpecHash, now, costs: { compute: 10n, inference: 5n, fees: 5n, contingency: 10n, targetMarginBps: 2000n, minimumProfit: 20n },
      customerMaxAtomic: 200n, policy: { version, paused: false, network: 'hedera:testnet', asset: '0.0.0',
        allowedRecipients: ['0.0.12345'], perJobCap: 200n, dailyCap: 500n, reserveFloor: 100n, approvalThreshold: 200n },
      daySpentAtomic: 0n, activeReservationsAtomic: 0n, confirmedBalanceAtomic: 1000n };
    const quote = issueCustomerQuote({ decision, quoteId: randomUUID(), treasuryAccountId: '0.0.98765', signer: quoteSigner });
    if (!('payload' in quote)) throw new Error('Synthetic quote declined.');
    const expected = { publicKey: quoteSigner.publicKey, jobSpecHash, treasuryAccountId: '0.0.98765', providerQuoteHash, specId, now };
    if (await storeCustomerQuoteInTransaction(client, quote, expected) !== 'CREATED') throw new Error('First quote was not stored.');
    if (await storeCustomerQuoteInTransaction(client, quote, expected) !== 'EXISTING') throw new Error('Exact replay was not idempotent.');
    const other = issueCustomerQuote({ decision, quoteId: randomUUID(), treasuryAccountId: '0.0.98765', signer: quoteSigner });
    if (!('payload' in other)) throw new Error('Second synthetic quote declined.');
    await client.query('SAVEPOINT replay');
    try {
      await storeCustomerQuoteInTransaction(client, other, expected);
      throw new Error('Provider offer was reused for another quote.');
    } catch (error) {
      await client.query('ROLLBACK TO SAVEPOINT replay');
      if ((error as Error).message === 'Provider offer was reused for another quote.') throw error;
    }
    await client.query('SAVEPOINT mutation');
    try {
      await client.query('UPDATE quotes SET price_atomic=1 WHERE id=$1', [quote.payload.quoteId]);
      throw new Error('Stored quote was mutable.');
    } catch (error) {
      await client.query('ROLLBACK TO SAVEPOINT mutation');
      if ((error as Error).message === 'Stored quote was mutable.') throw error;
    }
    process.stdout.write('CUSTOMER_QUOTE: CREATED, EXACT REPLAY IDEMPOTENT, PROVIDER OFFER REUSE DENIED, UPDATE REJECTED\n');
  } finally { await client.query('ROLLBACK'); client.release(); await pool.end(); }
}
void main().catch(() => { process.stderr.write('Hosted customer quote rollback test failed; connection details were not logged.\n'); process.exitCode = 1; });
