import { describe, expect, it } from 'vitest';
import { policyRulesSchema } from './policy-store.js';

const rules = { paused: false, network: 'hedera:testnet', asset: '0.0.0',
  allowedRecipients: ['0.0.123'], perJobCapAtomic: '100', dailyCapAtomic: '500',
  reserveFloorAtomic: '50', approvalThresholdAtomic: '80' };

describe('operator policy schema', () => {
  it('accepts bounded atomic-unit rules and a paused empty allowlist', () => {
    expect(policyRulesSchema.safeParse(rules).success).toBe(true);
    expect(policyRulesSchema.safeParse({ ...rules, paused: true, allowedRecipients: [] }).success).toBe(true);
  });
  it('rejects duplicate recipients, inconsistent caps, decimals and authority extensions', () => {
    expect(policyRulesSchema.safeParse({ ...rules, allowedRecipients: ['0.0.123', '0.0.123'] }).success).toBe(false);
    expect(policyRulesSchema.safeParse({ ...rules, dailyCapAtomic: '99' }).success).toBe(false);
    expect(policyRulesSchema.safeParse({ ...rules, perJobCapAtomic: '1.5' }).success).toBe(false);
    expect(policyRulesSchema.safeParse({ ...rules, approveSpend: true }).success).toBe(false);
    expect(policyRulesSchema.safeParse({ ...rules, allowedRecipients: [] }).success).toBe(false);
  });
});
