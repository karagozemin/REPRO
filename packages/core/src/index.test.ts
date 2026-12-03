import { describe, expect, it } from 'vitest';
import { FIXTURE_DIGEST, PROFILE, executeOwnedFixture, issueReceipt, newSigner, normalizeSpec, price, verifyReceipt } from './index.js';

describe('owned fixture vertical slice', () => {
  const input = { fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selector: 'passes', maxBudgetUnits: '100' };
  it('pins the owned fixture and rejects mutable or mismatched input', () => {
    const { spec } = normalizeSpec(input);
    expect(spec.specHash).toMatch(/^sha256:/);
    expect(() => normalizeSpec({ ...input, fixtureDigest: 'latest' })).toThrow();
    expect(() => normalizeSpec({ ...input, repository: 'https://example.com' })).toThrow();
  });
  it('declines an unprofitable budget using integer arithmetic', () => {
    const model = { compute: 20n, verifier: 0n, inference: 0n, fees: 0n, contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n };
    expect(price(model, 20n).accepted).toBe(false);
    expect(price(model, 34n).accepted).toBe(true);
  });
  it('runs real pass and fail assertions', () => {
    expect(executeOwnedFixture('passes').verdict).toBe('PASS');
    expect(executeOwnedFixture('fails').verdict).toBe('FAIL');
  });
  it('detects receipt tampering', () => {
    const signer = newSigner();
    const { spec } = normalizeSpec(input);
    const result = executeOwnedFixture('passes');
    const receipt = issueReceipt({ schemaVersion: '1.0', receiptId: 'r', jobId: 'j', mode: 'OWNED_FIXTURE', spec, verdict: result.verdict, assertion: result.assertion, execution: result.execution, payments: { customerTx: null, inputTxs: [] }, issuedAt: '2026-12-06T00:00:00.000Z', signerKeyId: signer.keyId }, signer);
    expect(verifyReceipt(receipt).integrity).toBe('VALID');
    expect(verifyReceipt({ ...receipt, payload: { ...receipt.payload, verdict: 'FAIL' } }).integrity).toBe('INVALID');
  });
});
