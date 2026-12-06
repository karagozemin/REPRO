import { describe, expect, it } from 'vitest';
import { digest } from './index.ts';
import { compareEvidence } from './evidence-comparison.ts';

const specHash = digest('immutable-spec');
const image = digest('reviewed-runtime-image');
const primary = {
  jobSpecHash: specHash,
  environment: { profileId: 'node-builtin-test-v1', runtimeImageDigest: image, runtimeVersion: 'node-20.9.0' },
  assertions: [{ id: 'regression', outcome: 'PASS' }, { id: 'edge-case', outcome: 'FAIL' }],
};
const expected = { expectedJobSpecHash: specHash, requiredAssertionIds: ['regression', 'edge-case'], primary, provider: primary };

describe('defined semantic evidence comparison', () => {
  it('agrees on assertion outcomes without comparing raw output logs', () => {
    expect(compareEvidence(expected)).toMatchObject({ assertionAgreement: 'AGREEMENT', environmentDifferences: [] });
  });
  it('reports disagreements and environment drift independently', () => {
    const provider = { ...primary, environment: { ...primary.environment, runtimeVersion: 'node-22.0.0' },
      assertions: [{ id: 'regression', outcome: 'FAIL' }, { id: 'edge-case', outcome: 'FAIL' }] };
    expect(compareEvidence({ ...expected, provider })).toMatchObject({ assertionAgreement: 'DISAGREEMENT',
      environmentDifferences: [{ field: 'runtimeVersion', primary: 'node-20.9.0', provider: 'node-22.0.0' }] });
    expect(compareEvidence({ ...expected, provider: { ...provider, assertions: provider.assertions.slice(1) } }).assertionAgreement).toBe('INCONCLUSIVE');
  });
  it('rejects unrelated jobs, duplicate and unknown assertions', () => {
    expect(() => compareEvidence({ ...expected, provider: { ...primary, jobSpecHash: digest('wrong') } })).toThrow();
    expect(() => compareEvidence({ ...expected, provider: { ...primary, assertions: [primary.assertions[0], primary.assertions[0]] } })).toThrow();
    expect(() => compareEvidence({ ...expected, requiredAssertionIds: ['regression'] })).toThrow();
  });
});
