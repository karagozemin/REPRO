import { sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { canonical, digest, newSigner } from './index.ts';
import { issueCustomerQuote, verifyCustomerQuote } from './customer-quote.ts';
import type { SpendPolicy } from './policy.ts';

const providerSigner = newSigner();
const quoteSigner = newSigner();
const identity = { name: 'verifier.repro.eth', publicKey: providerSigner.publicKey, paymentTarget: '0.0.12345', affiliation: 'SAME_OPERATOR' as const };
const now = new Date('2026-12-08T12:00:00.000Z');
const jobSpecHash = digest('admitted-job');
const providerPayload = {
  schemaVersion: '1.0', providerName: identity.name, jobSpecHash, signerKeyId: providerSigner.keyId,
  issuedAt: '2026-12-08T11:59:00.000Z', expiresAt: '2026-12-08T12:04:00.000Z',
  quoteId: '1adc3808-4124-4dad-818c-3772c55bfdac', affiliation: identity.affiliation,
  network: 'hedera:testnet', asset: '0.0.0', payTo: identity.paymentTarget, priceAtomic: '100',
};
const providerQuoteHash = digest(canonical(providerPayload));
const signedProviderQuote = {
  payload: providerPayload, payloadHash: providerQuoteHash, publicKey: providerSigner.publicKey,
  signature: sign(null, Buffer.concat([Buffer.from('REPRO-PROVIDER-QUOTE-v1\0'), Buffer.from(providerQuoteHash)]), providerSigner.privateKey).toString('base64url'),
};
const policy: SpendPolicy = {
  version: 4, paused: false, network: 'hedera:testnet', asset: '0.0.0',
  allowedRecipients: ['0.0.12345'], perJobCap: 200n, dailyCap: 500n,
  reserveFloor: 100n, approvalThreshold: 200n,
};
const input = {
  decision: {
    signedProviderQuote, providerIdentity: identity, jobSpecHash, now,
    costs: { compute: 10n, inference: 5n, fees: 5n, contingency: 10n, targetMarginBps: 2000n, minimumProfit: 20n },
    customerMaxAtomic: 200n, policy, daySpentAtomic: 0n, activeReservationsAtomic: 0n, confirmedBalanceAtomic: 1000n,
  },
  quoteId: 'b8d182d1-27f8-49ca-adc9-bd91319031b9', treasuryAccountId: '0.0.98765', signer: quoteSigner,
};

describe('signed customer quote from an eligible provider offer', () => {
  it('binds immutable spec, offer, treasury, price, policy and refund rule', () => {
    const issued = issueCustomerQuote(input);
    expect(issued).toHaveProperty('payload');
    if (!('payload' in issued)) throw new Error('expected signed quote');
    expect(issued.payload).toMatchObject({
      jobSpecHash, providerQuoteHash, providerPayTo: identity.paymentTarget,
      payTo: '0.0.98765', priceAtomic: '163', maxProviderSpendAtomic: '100',
      policyVersion: 4, refundPolicy: 'FULL_REFUND_IF_NO_VALID_RECEIPT',
      expiresAt: providerPayload.expiresAt,
    });
    expect(verifyCustomerQuote(issued, { publicKey: quoteSigner.publicKey, jobSpecHash, treasuryAccountId: '0.0.98765', providerQuoteHash, now })).toEqual(issued);
  });
  it('does not sign an unprofitable or policy-denied offer', () => {
    expect(issueCustomerQuote({ ...input, decision: { ...input.decision, customerMaxAtomic: 100n } })).toEqual({ status: 'DECLINED', code: 'UNPROFITABLE' });
    expect(issueCustomerQuote({ ...input, decision: { ...input.decision, policy: { ...policy, paused: true } } })).toEqual({ status: 'DECLINED', code: 'POLICY_DENIED' });
    expect(() => issueCustomerQuote({ ...input, treasuryAccountId: identity.paymentTarget })).toThrow();
  });
  it('rejects price, recipient, signature, spec and expiry substitutions', () => {
    const issued = issueCustomerQuote(input);
    if (!('payload' in issued)) throw new Error('expected signed quote');
    const expected = { publicKey: quoteSigner.publicKey, jobSpecHash, treasuryAccountId: '0.0.98765', providerQuoteHash, now };
    expect(() => verifyCustomerQuote({ ...issued, payload: { ...issued.payload, priceAtomic: '1' } }, expected)).toThrow();
    expect(() => verifyCustomerQuote({ ...issued, payload: { ...issued.payload, payTo: '0.0.88888' } }, expected)).toThrow();
    expect(() => verifyCustomerQuote({ ...issued, signature: 'AAAA' }, expected)).toThrow();
    expect(() => verifyCustomerQuote(issued, { ...expected, jobSpecHash: digest('other') })).toThrow();
    expect(() => verifyCustomerQuote(issued, { ...expected, providerQuoteHash: digest('other') })).toThrow();
    expect(() => verifyCustomerQuote(issued, { ...expected, now: new Date(providerPayload.expiresAt) })).toThrow();
  });
});
