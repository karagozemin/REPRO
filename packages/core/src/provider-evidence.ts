import { createPublicKey, verify } from 'node:crypto';
import type pg from 'pg';
import { z } from 'zod';
import { canonical, digest, DomainError } from './index.ts';

const hash = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const name = z.string().regex(/^[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+$/);
const encoded = z.string().regex(/^[A-Za-z0-9_-]+$/).max(500);
const account = z.string().regex(/^\d+\.\d+\.\d+$/);
const isoTime = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
const identitySchema = z.object({ name, publicKey: encoded, paymentTarget: account, affiliation: z.enum(['SAME_OPERATOR', 'INDEPENDENT_OPERATOR', 'UNKNOWN']) }).strict();
const common = { schemaVersion: z.literal('1.0'), providerName: name, jobSpecHash: hash, signerKeyId: hash, issuedAt: isoTime, expiresAt: isoTime };
const quotePayload = z.object({ ...common, quoteId: z.uuid(), affiliation: identitySchema.shape.affiliation, network: z.literal('hedera:testnet'), asset: z.literal('0.0.0'), payTo: account, priceAtomic: z.string().regex(/^[1-9][0-9]{0,77}$/) }).strict();
const resultPayload = z.object({ ...common, resultId: z.uuid(), quoteId: z.uuid(), verdict: z.enum(['PASS', 'FAIL', 'INCONCLUSIVE']), outputHash: hash, environmentHash: hash }).strict();
const quoteEnvelope = z.object({ payload: quotePayload, payloadHash: hash, publicKey: encoded, signature: encoded }).strict();
const resultEnvelope = z.object({ payload: resultPayload, payloadHash: hash, publicKey: encoded, signature: encoded }).strict();

export type ProviderIdentity = z.infer<typeof identitySchema>;
export type VerifiedProviderQuote = { payload: z.infer<typeof quotePayload>; payloadHash: string };
export type VerifiedProviderResult = { payload: z.infer<typeof resultPayload>; payloadHash: string };

function checkFreshness(issuedAt: string, expiresAt: string, now: Date) {
  const issued = Date.parse(issuedAt);
  const expires = Date.parse(expiresAt);
  const current = now.getTime();
  if (!Number.isFinite(issued) || !Number.isFinite(expires) || !Number.isFinite(current) ||
      new Date(issued).toISOString() !== issuedAt || new Date(expires).toISOString() !== expiresAt ||
      issued > current + 60_000 || expires <= current || expires <= issued || expires - issued > 300_000) {
    throw new DomainError('QUOTE_EXPIRED', 'Provider evidence is expired or has invalid time bounds.');
  }
}

function checkSignature(payload: unknown, payloadHash: string, publicKey: string, signature: string, expectedKey: string, domain: string) {
  if (publicKey !== expectedKey || (payload as { signerKeyId?: string }).signerKeyId !== digest(expectedKey)) {
    throw new DomainError('INVALID_IDENTITY', 'Provider signing identity does not match the pinned key.');
  }
  const actualHash = digest(canonical(payload));
  if (actualHash !== payloadHash) throw new DomainError('VERIFIER_INVALID', 'Provider payload digest does not match.');
  try {
    const key = createPublicKey({ key: Buffer.from(publicKey, 'base64url'), format: 'der', type: 'spki' });
    if (key.asymmetricKeyType !== 'ed25519' || !verify(null, Buffer.concat([Buffer.from(domain), Buffer.from(payloadHash)]), key, Buffer.from(signature, 'base64url'))) {
      throw new Error('signature mismatch');
    }
  } catch { throw new DomainError('VERIFIER_INVALID', 'Provider signature is invalid.'); }
}

export function verifyProviderQuote(input: unknown, expected: { identity: ProviderIdentity; jobSpecHash: string; now: Date }): VerifiedProviderQuote {
  const parsed = quoteEnvelope.safeParse(input);
  const identity = identitySchema.safeParse(expected.identity);
  if (!parsed.success || !identity.success || !hash.safeParse(expected.jobSpecHash).success) throw new DomainError('VERIFIER_INVALID', 'Provider quote schema is invalid.');
  const { payload, payloadHash, publicKey, signature } = parsed.data;
  if (payload.providerName !== identity.data.name || payload.jobSpecHash !== expected.jobSpecHash || payload.affiliation !== identity.data.affiliation || payload.payTo !== identity.data.paymentTarget) {
    throw new DomainError('VERIFIER_INVALID', 'Provider quote is not bound to the expected job and identity.');
  }
  checkFreshness(payload.issuedAt, payload.expiresAt, expected.now);
  checkSignature(payload, payloadHash, publicKey, signature, identity.data.publicKey, 'REPRO-PROVIDER-QUOTE-v1\0');
  return { payload, payloadHash };
}

export function verifyProviderResult(input: unknown, expected: { identity: ProviderIdentity; jobSpecHash: string; quoteId: string; now: Date }): VerifiedProviderResult {
  const parsed = resultEnvelope.safeParse(input);
  const identity = identitySchema.safeParse(expected.identity);
  if (!parsed.success || !identity.success || !hash.safeParse(expected.jobSpecHash).success || !z.uuid().safeParse(expected.quoteId).success) {
    throw new DomainError('VERIFIER_INVALID', 'Provider result schema is invalid.');
  }
  const { payload, payloadHash, publicKey, signature } = parsed.data;
  if (payload.providerName !== identity.data.name || payload.jobSpecHash !== expected.jobSpecHash || payload.quoteId !== expected.quoteId) {
    throw new DomainError('VERIFIER_INVALID', 'Provider result is not bound to the expected quote and job.');
  }
  checkFreshness(payload.issuedAt, payload.expiresAt, expected.now);
  checkSignature(payload, payloadHash, publicKey, signature, identity.data.publicKey, 'REPRO-PROVIDER-RESULT-v1\0');
  return { payload, payloadHash };
}

// The caller must keep this insert in the same transaction as accepting the
// provider attempt. A repeat result ID or second result for one quote is denied.
export async function claimProviderResultInTransaction(client: pg.PoolClient, result: VerifiedProviderResult): Promise<boolean> {
  const row = await client.query(
    `INSERT INTO provider_result_claims(provider_name,result_id,quote_id,job_spec_hash,payload_hash)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING result_id`,
    [result.payload.providerName, result.payload.resultId, result.payload.quoteId, result.payload.jobSpecHash, result.payloadHash],
  );
  return row.rowCount === 1;
}
