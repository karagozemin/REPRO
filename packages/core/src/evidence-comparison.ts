import { z } from 'zod';
import { DomainError } from './index.ts';

const hash = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const assertionId = z.string().regex(/^[a-zA-Z0-9._/-]{1,128}$/);
const observation = z.object({ id: assertionId, outcome: z.enum(['PASS', 'FAIL', 'INCONCLUSIVE']) }).strict();
const report = z.object({
  jobSpecHash: hash,
  environment: z.object({ profileId: z.string().min(1).max(128), runtimeImageDigest: hash, runtimeVersion: z.string().min(1).max(128) }).strict(),
  assertions: z.array(observation).max(256),
}).strict();

export type ComparisonResult = {
  assertionAgreement: 'AGREEMENT' | 'DISAGREEMENT' | 'INCONCLUSIVE';
  assertions: { id: string; primary: 'PASS' | 'FAIL' | 'INCONCLUSIVE' | 'MISSING'; provider: 'PASS' | 'FAIL' | 'INCONCLUSIVE' | 'MISSING'; match: boolean }[];
  environmentDifferences: { field: 'profileId' | 'runtimeImageDigest' | 'runtimeVersion'; primary: string; provider: string }[];
};

// Compare defined assertion outcomes, never raw logs or output byte equality.
// Signature and job-binding validation must happen before this function is called.
export function compareEvidence(input: {
  primary: unknown; provider: unknown; expectedJobSpecHash: string; requiredAssertionIds: readonly string[];
}): ComparisonResult {
  const primary = report.safeParse(input.primary);
  const provider = report.safeParse(input.provider);
  if (!primary.success || !provider.success || !hash.safeParse(input.expectedJobSpecHash).success ||
      primary.data.jobSpecHash !== input.expectedJobSpecHash || provider.data.jobSpecHash !== input.expectedJobSpecHash) {
    throw new DomainError('VERIFIER_INVALID', 'Evidence schema or immutable job binding is invalid.');
  }
  const ids = input.requiredAssertionIds;
  if (ids.length < 1 || ids.length > 256 || new Set(ids).size !== ids.length || ids.some(id => !assertionId.safeParse(id).success)) {
    throw new DomainError('INVALID_SPEC', 'Required assertion set is invalid.');
  }
  const required = new Set(ids);
  for (const evidence of [primary.data, provider.data]) {
    const seen = new Set<string>();
    for (const assertion of evidence.assertions) {
      if (!required.has(assertion.id) || seen.has(assertion.id)) throw new DomainError('VERIFIER_INVALID', 'Evidence contains an unexpected or duplicate assertion.');
      seen.add(assertion.id);
    }
  }
  type Outcome = 'PASS' | 'FAIL' | 'INCONCLUSIVE';
  const primaryMap = new Map<string, Outcome>(primary.data.assertions.map(item => [item.id, item.outcome as Outcome]));
  const providerMap = new Map<string, Outcome>(provider.data.assertions.map(item => [item.id, item.outcome as Outcome]));
  const assertions = ids.map((id): ComparisonResult['assertions'][number] => {
    const p = primaryMap.get(id) ?? 'MISSING';
    const v = providerMap.get(id) ?? 'MISSING';
    return { id, primary: p, provider: v, match: p === v && (p === 'PASS' || p === 'FAIL') };
  });
  const disagreement = assertions.some(item => item.primary !== 'MISSING' && item.provider !== 'MISSING' &&
    item.primary !== 'INCONCLUSIVE' && item.provider !== 'INCONCLUSIVE' && item.primary !== item.provider);
  const incomplete = assertions.some(item => item.primary === 'MISSING' || item.provider === 'MISSING' ||
    item.primary === 'INCONCLUSIVE' || item.provider === 'INCONCLUSIVE');
  const fields = ['profileId', 'runtimeImageDigest', 'runtimeVersion'] as const;
  const environmentDifferences = fields.flatMap(field => {
    const p = primary.data.environment[field];
    const v = provider.data.environment[field];
    return p === v ? [] : [{ field, primary: p, provider: v }];
  });
  return { assertionAgreement: disagreement ? 'DISAGREEMENT' : incomplete ? 'INCONCLUSIVE' : 'AGREEMENT', assertions, environmentDifferences };
}
