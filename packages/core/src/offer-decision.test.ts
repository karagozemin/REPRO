import { sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { canonical, digest, newSigner } from './index.ts';
import { evaluateProviderOffer } from './offer-decision.ts';
import type { SpendPolicy } from './policy.ts';

const signer = newSigner();
const identity = { name: 'verifier.repro.eth', publicKey: signer.publicKey, paymentTarget: '0.0.12345', affiliation: 'SAME_OPERATOR' as const };
const jobSpecHash = digest('admitted-job');
const now = new Date('2026-12-08T12:00:00.000Z');
const quote = {
  schemaVersion: '1.0', providerName: identity.name, jobSpecHash, signerKeyId: signer.keyId,
  issuedAt: '2026-12-08T11:59:00.000Z', expiresAt: '2026-12-08T12:04:00.000Z',
  quoteId: '1adc3808-4124-4dad-818c-3772c55bfdac', affiliation: identity.affiliation,
  network: 'hedera:testnet', asset: '0.0.0', payTo: identity.paymentTarget, priceAtomic: '100',
};
const payloadHash = digest(canonical(quote));
const signedProviderQuote = {
  payload: quote, payloadHash, publicKey: signer.publicKey,
  signature: sign(null, Buffer.concat([Buffer.from('REPRO-PROVIDER-QUOTE-v1\0'), Buffer.from(payloadHash)]), signer.privateKey).toString('base64url'),
};
const policy: SpendPolicy = {
  version: 1, paused: false, network: 'hedera:testnet', asset: '0.0.0',
  allowedRecipients: ['0.0.12345'], perJobCap: 200n, dailyCap: 500n,
  reserveFloor: 100n, approvalThreshold: 200n,
};
const input = {
  signedProviderQuote, providerIdentity: identity, jobSpecHash, now,
  costs: { compute: 10n, inference: 5n, fees: 5n, contingency: 10n, targetMarginBps: 2000n, minimumProfit: 20n },
  customerMaxAtomic: 200n, policy, daySpentAtomic: 0n, activeReservationsAtomic: 0n, confirmedBalanceAtomic: 1000n,
};

describe('economic decision over a signed provider offer', () => {
  it('returns an acceptable forecast bound to the verified quote and policy', () => {
    const decision = evaluateProviderOffer(input);
    expect(decision).toMatchObject({ status: 'ACCEPTABLE', providerQuoteId: quote.quoteId, payTo: identity.paymentTarget, estimatedCostAtomic: '130', minimumCustomerPriceAtomic: '163', reservedProviderSpendAtomic: '100', policyVersion: 1 });
  });
  it('declines an unaffordable request before any payment or reservation', () => {
    expect(evaluateProviderOffer({ ...input, customerMaxAtomic: 100n })).toMatchObject({ status: 'DECLINED', code: 'UNPROFITABLE' });
    expect(evaluateProviderOffer({ ...input, policy: { ...policy, allowedRecipients: [] } })).toMatchObject({ status: 'DECLINED', code: 'POLICY_DENIED' });
    expect(evaluateProviderOffer({ ...input, confirmedBalanceAtomic: 150n })).toMatchObject({ status: 'DECLINED', code: 'BUDGET_EXCEEDED' });
    expect(evaluateProviderOffer({ ...input, policy: { ...policy, paused: true } })).toMatchObject({ status: 'DECLINED', code: 'POLICY_DENIED' });
  });
  it('rejects negative economic inputs and unsigned price substitution', () => {
    expect(() => evaluateProviderOffer({ ...input, costs: { ...input.costs, fees: -1n } })).toThrow();
    expect(() => evaluateProviderOffer({ ...input, activeReservationsAtomic: -1n })).toThrow();
    expect(() => evaluateProviderOffer({ ...input, signedProviderQuote: { ...signedProviderQuote, payload: { ...quote, priceAtomic: '1' } } })).toThrow();
  });
});
