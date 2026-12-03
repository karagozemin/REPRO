import { describe, expect, it } from 'vitest';
import { authorizeSpend, transition, type SpendPolicy } from './policy.js';

describe('deterministic policy boundary', () => {
  const policy: SpendPolicy = { version: 3, paused: false, network: 'hedera:testnet', asset: '0.0.0', allowedRecipients: ['0.0.123'], perJobCap: 100n, dailyCap: 200n, reserveFloor: 50n, approvalThreshold: 80n };
  const request = { network: 'hedera:testnet', asset: '0.0.0', recipient: '0.0.123', amount: 60n, daySpent: 20n, activeReservations: 30n, confirmedBalance: 200n };
  it('reserves permitted spend and rejects destination substitution', () => {
    expect(authorizeSpend(policy, request).reservedAmount).toBe(60n);
    expect(() => authorizeSpend(policy, { ...request, recipient: '0.0.999' })).toThrow();
  });
  it('enforces cap, floor, pause and current approval', () => {
    expect(() => authorizeSpend(policy, { ...request, daySpent: 150n })).toThrow();
    expect(() => authorizeSpend(policy, { ...request, confirmedBalance: 100n })).toThrow();
    expect(() => authorizeSpend({ ...policy, paused: true }, request)).toThrow();
    expect(() => authorizeSpend(policy, { ...request, amount: 90n, confirmedBalance: 300n, approvedPolicyVersion: 2 })).toThrow();
    expect(authorizeSpend(policy, { ...request, amount: 90n, confirmedBalance: 300n, approvedPolicyVersion: 3 }).reservedAmount).toBe(90n);
  });
  it('rejects impossible state changes', () => {
    expect(transition('QUOTED', 'PAYMENT_PENDING')).toBe('PAYMENT_PENDING');
    expect(() => transition('QUOTED', 'DELIVERED')).toThrow();
  });
});
