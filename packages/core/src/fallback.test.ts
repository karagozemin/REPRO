import { describe, expect, it } from 'vitest';
import { newSigner, digest, DomainError } from './index.ts';
import { selectFallback } from './fallback.ts';
import { issueProviderQuote, type ProviderIdentity } from './provider-evidence.ts';
import type { SpendPolicy } from './policy.ts';

const now = new Date('2026-12-09T12:00:00.000Z');
const jobSpecHash = digest('repro fallback fixture');
const signer = newSigner();
const policy: SpendPolicy = { version: 3, paused: false, network: 'hedera:testnet', asset: '0.0.0',
  allowedRecipients: ['0.0.2', '0.0.3'], perJobCap: 100n, dailyCap: 1000n,
  reserveFloor: 100n, approvalThreshold: 100n };
function candidate(name: string, recipient: string, priceAtomic: string) {
  const identity: ProviderIdentity = { name, publicKey: signer.publicKey,
    paymentTarget: recipient, affiliation: 'SAME_OPERATOR' };
  return { identity, signedQuote: issueProviderQuote({ identity, jobSpecHash,
    quoteId: crypto.randomUUID(), priceAtomic, now, signer }) };
}
function request(overrides: Record<string, unknown> = {}) {
  return { reason: 'DISAGREEMENT' as const, jobSpecHash, now,
    attemptedProviders: ['first.repro.eth'], maxAttempts: 3,
    maxProviderSpendAtomic: 80n, committedProviderSpendAtomic: 20n,
    candidates: [candidate('third.repro.eth', '0.0.3', '50'), candidate('second.repro.eth', '0.0.2', '30')],
    policy, daySpentAtomic: 0n, activeReservationsAtomic: 0n,
    confirmedBalanceAtomic: 500n, ...overrides };
}

describe('bounded verifier fallback', () => {
  it('chooses the cheapest signed alternate inside the remaining reserve and policy', () => {
    expect(selectFallback(request())).toMatchObject({ status: 'SELECTED', providerName: 'second.repro.eth',
      priceAtomic: '30', remainingAfterAtomic: '30', policyVersion: 3, affiliation: 'SAME_OPERATOR' });
  });
  it('stops at attempt limit before examining providers', () => {
    expect(selectFallback(request({ attemptedProviders: ['first.repro.eth', 'second.repro.eth'], maxAttempts: 2 })))
      .toEqual({ status: 'DECLINED', code: 'ATTEMPT_LIMIT' });
  });
  it('will not reuse a provider or accept a quote for another immutable job', () => {
    const reused = candidate('first.repro.eth', '0.0.2', '1');
    const wrongJob = candidate('second.repro.eth', '0.0.2', '2');
    expect(selectFallback(request({ candidates: [reused, wrongJob], jobSpecHash: digest('different') })))
      .toEqual({ status: 'DECLINED', code: 'NO_ELIGIBLE_ALTERNATE' });
  });
  it('rejects offers that consume more than the remaining quote budget', () => {
    expect(selectFallback(request({ committedProviderSpendAtomic: 70n })))
      .toEqual({ status: 'DECLINED', code: 'BUDGET_EXCEEDED' });
  });
  it('enforces operator pause and reserve floor', () => {
    expect(selectFallback(request({ policy: { ...policy, paused: true } })))
      .toEqual({ status: 'DECLINED', code: 'POLICY_DENIED' });
    expect(selectFallback(request({ confirmedBalanceAtomic: 100n })))
      .toEqual({ status: 'DECLINED', code: 'BUDGET_EXCEEDED' });
  });
  it('rejects inconsistent attempt and committed-spend inputs', () => {
    expect(() => selectFallback(request({ attemptedProviders: ['first.repro.eth', 'first.repro.eth'] })))
      .toThrow(DomainError);
    expect(() => selectFallback(request({ committedProviderSpendAtomic: 81n }))).toThrow(DomainError);
  });
});
