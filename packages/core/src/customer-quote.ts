import { createPublicKey, sign, verify, type KeyObject } from 'node:crypto';
import { z } from 'zod';
import { canonical, digest, DomainError } from './index.ts';
import { evaluateProviderOffer, type OfferDecisionInput } from './offer-decision.ts';

const hash = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const account = z.string().regex(/^\d+\.\d+\.\d+$/);
const atomic = z.string().regex(/^[1-9][0-9]{0,77}$/);
const encoded = z.string().regex(/^[A-Za-z0-9_-]+$/).max(500);
const isoTime = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
const domain = Buffer.from('REPRO-CUSTOMER-QUOTE-v1\0');

const payloadSchema = z.object({
  schemaVersion: z.literal('1.0'),
  quoteId: z.uuid(),
  jobSpecHash: hash,
  providerName: z.string().min(1).max(255),
  providerQuoteId: z.uuid(),
  providerQuoteHash: hash,
  providerPayTo: account,
  providerAffiliation: z.enum(['SAME_OPERATOR', 'INDEPENDENT_OPERATOR', 'UNKNOWN']),
  network: z.literal('hedera:testnet'),
  asset: z.literal('0.0.0'),
  payTo: account,
  priceAtomic: atomic,
  estimatedCostAtomic: atomic,
  maxProviderSpendAtomic: atomic,
  projectedMarginAtomic: atomic,
  policyVersion: z.number().int().positive(),
  refundPolicy: z.literal('FULL_REFUND_IF_NO_VALID_RECEIPT'),
  issuedAt: isoTime,
  expiresAt: isoTime,
  signerKeyId: hash,
}).strict();
const envelopeSchema = z.object({ payload: payloadSchema, payloadHash: hash, publicKey: encoded, signature: encoded }).strict();
export type CustomerQuote = z.infer<typeof envelopeSchema>;

export function issueCustomerQuote(input: {
  decision: OfferDecisionInput;
  quoteId: string;
  treasuryAccountId: string;
  signer: { privateKey: KeyObject; publicKey: string };
}): CustomerQuote | { status: 'DECLINED'; code: 'UNPROFITABLE' | 'POLICY_DENIED' | 'BUDGET_EXCEEDED' } {
  const decision = evaluateProviderOffer(input.decision);
  if (decision.status === 'DECLINED') return { status: 'DECLINED', code: decision.code };
  if (!account.safeParse(input.treasuryAccountId).success || input.treasuryAccountId === decision.payTo) {
    throw new DomainError('INVALID_SPEC', 'Customer payment target must be a distinct pinned treasury account.');
  }
  if (input.signer.privateKey.asymmetricKeyType !== 'ed25519') throw new DomainError('INVALID_SIGNER', 'Customer quote signer must be Ed25519.');
  const derivedPublicKey = createPublicKey(input.signer.privateKey).export({ type: 'spki', format: 'der' }).toString('base64url');
  if (derivedPublicKey !== input.signer.publicKey) throw new DomainError('INVALID_SIGNER', 'Quote signing key pair does not match.');
  const issuedAt = input.decision.now.toISOString();
  const expiresAt = new Date(Math.min(Date.parse(decision.providerExpiresAt), input.decision.now.getTime() + 300_000)).toISOString();
  if (expiresAt <= issuedAt) throw new DomainError('QUOTE_EXPIRED', 'Provider offer does not leave a valid customer quote window.');
  const payload = payloadSchema.parse({
    schemaVersion: '1.0', quoteId: input.quoteId, jobSpecHash: decision.jobSpecHash,
    providerName: decision.providerName, providerQuoteId: decision.providerQuoteId,
    providerQuoteHash: decision.providerQuoteHash, providerPayTo: decision.payTo,
    providerAffiliation: decision.affiliation, network: decision.network, asset: decision.asset,
    payTo: input.treasuryAccountId, priceAtomic: decision.minimumCustomerPriceAtomic,
    estimatedCostAtomic: decision.estimatedCostAtomic, maxProviderSpendAtomic: decision.providerPriceAtomic,
    projectedMarginAtomic: decision.projectedMarginAtomic, policyVersion: decision.policyVersion,
    refundPolicy: 'FULL_REFUND_IF_NO_VALID_RECEIPT', issuedAt, expiresAt,
    signerKeyId: digest(input.signer.publicKey),
  });
  const payloadHash = digest(canonical(payload));
  return { payload, payloadHash, publicKey: input.signer.publicKey,
    signature: sign(null, Buffer.concat([domain, Buffer.from(payloadHash)]), input.signer.privateKey).toString('base64url') };
}

export function verifyCustomerQuote(input: unknown, expected: {
  publicKey: string; jobSpecHash: string; treasuryAccountId: string; providerQuoteHash: string; now: Date;
}): CustomerQuote {
  const parsed = envelopeSchema.safeParse(input);
  if (!parsed.success) throw new DomainError('INVALID_SPEC', 'Customer quote schema is invalid.');
  const quote = parsed.data;
  const p = quote.payload;
  if (quote.publicKey !== expected.publicKey || p.signerKeyId !== digest(expected.publicKey) ||
      p.jobSpecHash !== expected.jobSpecHash || p.providerQuoteHash !== expected.providerQuoteHash ||
      p.payTo !== expected.treasuryAccountId || p.providerPayTo === p.payTo) {
    throw new DomainError('INVALID_IDENTITY', 'Customer quote binding does not match trusted inputs.');
  }
  const issued = Date.parse(p.issuedAt);
  const expires = Date.parse(p.expiresAt);
  const now = expected.now.getTime();
  if (!Number.isFinite(now) || !Number.isFinite(issued) || !Number.isFinite(expires) ||
      new Date(issued).toISOString() !== p.issuedAt ||
      new Date(expires).toISOString() !== p.expiresAt || issued > now + 60_000 ||
      expires <= now || expires <= issued || expires - issued > 300_000) {
    throw new DomainError('QUOTE_EXPIRED', 'Customer quote is expired or has invalid time bounds.');
  }
  const actualHash = digest(canonical(p));
  if (actualHash !== quote.payloadHash) throw new DomainError('VERIFIER_INVALID', 'Customer quote digest does not match.');
  try {
    const key = createPublicKey({ key: Buffer.from(quote.publicKey, 'base64url'), format: 'der', type: 'spki' });
    if (key.asymmetricKeyType !== 'ed25519' || !verify(null, Buffer.concat([domain, Buffer.from(actualHash)]), key, Buffer.from(quote.signature, 'base64url'))) throw new Error('signature mismatch');
  } catch { throw new DomainError('VERIFIER_INVALID', 'Customer quote signature is invalid.'); }
  return quote;
}
