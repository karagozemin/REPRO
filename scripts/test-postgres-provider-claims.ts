import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.ts';
import { claimProviderResultInTransaction, type VerifiedProviderResult } from '../packages/core/src/provider-evidence.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database URL required.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 1 });
  const client = await pool.connect();
  await client.query('BEGIN');
  try {
    const quoteId = randomUUID();
    const payload = { providerName: 'verifier.repro.eth', resultId: randomUUID(), quoteId, jobSpecHash: `sha256:${'a'.repeat(64)}` } as VerifiedProviderResult['payload'];
    const evidence: VerifiedProviderResult = { payload, payloadHash: `sha256:${'b'.repeat(64)}` };
    if (!await claimProviderResultInTransaction(client, evidence)) throw new Error('First result was not claimed.');
    if (await claimProviderResultInTransaction(client, evidence)) throw new Error('Duplicate result was accepted.');
    const alternative = { ...evidence, payload: { ...payload, resultId: randomUUID() }, payloadHash: `sha256:${'c'.repeat(64)}` };
    if (await claimProviderResultInTransaction(client, alternative)) throw new Error('Second result for the same provider quote was accepted.');
    const count = await client.query<{ count: string }>('SELECT count(*)::text AS count FROM provider_result_claims WHERE quote_id=$1', [quoteId]);
    if (count.rows[0]?.count !== '1') throw new Error('Replay constraint left an unexpected claim count.');
    await client.query('SAVEPOINT before_mutation');
    try {
      await client.query('UPDATE provider_result_claims SET payload_hash=$1 WHERE provider_name=$2 AND result_id=$3', [`sha256:${'d'.repeat(64)}`, payload.providerName, payload.resultId]);
      throw new Error('Append-only claim was updated.');
    } catch (error) {
      await client.query('ROLLBACK TO SAVEPOINT before_mutation');
      if ((error as Error).message === 'Append-only claim was updated.') throw error;
    }
    process.stdout.write('PROVIDER_RESULT: FIRST CLAIM ACCEPTED, REPLAY DENIED, SECOND QUOTE RESULT DENIED, UPDATE REJECTED\n');
  } finally { await client.query('ROLLBACK'); client.release(); await pool.end(); }
}
void main().catch(() => { process.stderr.write('Hosted provider-result claim test failed; no connection details were logged.\n'); process.exitCode = 1; });
