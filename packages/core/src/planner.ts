import { z } from 'zod';
import { DomainError } from './index.js';

const selector = z.string().min(1).max(160).regex(/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.node-test\.mjs$/);

export const planningProposalSchema = z.object({
  profileId: z.literal('node-builtin-test-v1'),
  assertions: z.tuple([z.object({ kind: z.literal('NODE_TEST_EXIT_OBSERVED'), selector }).strict()]),
  providerRequirements: z.object({ capability: z.literal('ISOLATED_NODE_TEST'), networkAccess: z.literal(false) }).strict(),
  estimatedResources: z.object({ runtimeMs: z.number().int().min(1).max(30_000), outputBytes: z.number().int().min(0).max(65_536) }).strict(),
  riskFlags: z.array(z.enum(['UNTRUSTED_SOURCE', 'UNKNOWN_DEPENDENCY', 'NATIVE_EXTENSION', 'REVIEW_REQUIRED'])).max(8),
  confidence: z.number().min(0).max(1),
  reasonCode: z.enum(['STANDARD_NODE_TEST', 'NEEDS_REVIEW']),
}).strict();

export type PlanningProposal = z.infer<typeof planningProposalSchema>;

export function validatePlanningProposal(value: unknown, admitted: { profile: string; selector: string }): PlanningProposal {
  const parsed = planningProposalSchema.safeParse(value);
  if (!parsed.success) throw new DomainError('INVALID_PLAN', 'Planning proposal has unsupported fields or exceeds the safe profile.');
  const plan = parsed.data;
  if (plan.profileId !== admitted.profile || plan.assertions[0].selector !== admitted.selector) throw new DomainError('INVALID_PLAN', 'Planning proposal does not match the admitted immutable specification.');
  return plan;
}
