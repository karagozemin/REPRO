import { describe, expect, it } from 'vitest';
import { validatePlanningProposal } from './planner.js';

const admitted = { profile: 'node-builtin-test-v1', selector: 'fixtures/remote-node/behavior.node-test.mjs' };
const proposal = { profileId: 'node-builtin-test-v1', assertions: [{ kind: 'NODE_TEST_EXIT_OBSERVED', selector: admitted.selector }], providerRequirements: { capability: 'ISOLATED_NODE_TEST', networkAccess: false }, estimatedResources: { runtimeMs: 10_000, outputBytes: 4096 }, riskFlags: ['UNTRUSTED_SOURCE'], confidence: 0.7, reasonCode: 'STANDARD_NODE_TEST' };

describe('typed planning boundary', () => {
  it('accepts a bounded observation plan tied to the admitted spec', () => {
    expect(validatePlanningProposal(proposal, admitted).assertions[0].selector).toBe(admitted.selector);
  });
  it('rejects injected authority, changed selector and unsafe resources', () => {
    expect(() => validatePlanningProposal({ ...proposal, approveSpend: true }, admitted)).toThrow();
    expect(() => validatePlanningProposal({ ...proposal, assertions: [{ kind: 'NODE_TEST_EXIT_OBSERVED', selector: 'fixtures/remote-node/behavior-fail.node-test.mjs' }] }, admitted)).toThrow();
    expect(() => validatePlanningProposal({ ...proposal, providerRequirements: { capability: 'ISOLATED_NODE_TEST', networkAccess: true } }, admitted)).toThrow();
    expect(() => validatePlanningProposal({ ...proposal, estimatedResources: { runtimeMs: 60_000, outputBytes: 4096 } }, admitted)).toThrow();
  });
});
