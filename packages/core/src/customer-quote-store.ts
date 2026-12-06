import type pg from 'pg';
import { DomainError } from './index.ts';
import { verifyCustomerQuote } from './customer-quote.ts';

// Caller owns the transaction. Reserve funds and record the accepted quote in
// that same transaction before any public purchase path is enabled.
export async function storeCustomerQuoteInTransaction(client: pg.PoolClient, input: unknown, expected: {
  publicKey: string; jobSpecHash: string; treasuryAccountId: string; providerQuoteHash: string;
  specId: string; now: Date;
}): Promise<'CREATED' | 'EXISTING'> {
  const quote = verifyCustomerQuote(input, expected);
  const p = quote.payload;
  const result = await client.query<{ id: string }>(`
    INSERT INTO quotes (id, spec_id, policy_version, network, asset, price_atomic,
      estimated_cost_atomic, max_spend_atomic, expires_at, signed_payload, signature,
      provider_name, provider_quote_id, provider_quote_hash, payload_hash,
      signer_public_key, pay_to, provider_pay_to, issued_at, refund_policy)
    SELECT $1, s.id, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10,
      $11, $12, $13, $14, $15, $16, $17, $18, $19
    FROM job_specs s WHERE s.id=$20 AND s.spec_hash=$21
    ON CONFLICT (id) DO NOTHING RETURNING id`, [
    p.quoteId, p.policyVersion, p.network, p.asset, p.priceAtomic,
    p.estimatedCostAtomic, p.maxProviderSpendAtomic, p.expiresAt,
    JSON.stringify(p), quote.signature, p.providerName, p.providerQuoteId,
    p.providerQuoteHash, quote.payloadHash, quote.publicKey, p.payTo,
    p.providerPayTo, p.issuedAt, p.refundPolicy, expected.specId, p.jobSpecHash,
  ]).catch((error: unknown) => {
    if ((error as { code?: string }).code === '23505') throw new DomainError('POLICY_DENIED', 'Provider offer is already bound to another customer quote.');
    if ((error as { code?: string }).code === '23503') throw new DomainError('POLICY_DENIED', 'Pinned policy version is unavailable.');
    throw error;
  });
  if (result.rowCount === 1) return 'CREATED';
  const existing = await client.query<{ payload_hash: string; signature: string; spec_id: string }>(
    'SELECT payload_hash, signature, spec_id FROM quotes WHERE id=$1', [p.quoteId]);
  const row = existing.rows[0];
  if (row?.payload_hash.trim() === quote.payloadHash && row.signature === quote.signature && row.spec_id === expected.specId) return 'EXISTING';
  throw new DomainError('INVALID_SPEC', 'Quote ID conflicts with another payload or the admitted spec is missing.');
}
