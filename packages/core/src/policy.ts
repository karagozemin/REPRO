import { DomainError } from './index.js';

export type SpendPolicy = {
  version: number;
  paused: boolean;
  network: string;
  asset: string;
  allowedRecipients: readonly string[];
  perJobCap: bigint;
  dailyCap: bigint;
  reserveFloor: bigint;
  approvalThreshold: bigint;
};
export type SpendRequest = {
  network: string; asset: string; recipient: string; amount: bigint;
  daySpent: bigint; activeReservations: bigint; confirmedBalance: bigint;
  approvedPolicyVersion?: number;
};

export function authorizeSpend(policy: SpendPolicy, request: SpendRequest): { policyVersion: number; reservedAmount: bigint } {
  if (!Number.isSafeInteger(policy.version) || policy.version < 1 || [policy.perJobCap, policy.dailyCap, policy.reserveFloor, policy.approvalThreshold, request.daySpent, request.activeReservations, request.confirmedBalance].some(value => value < 0n))
    throw new DomainError('INVALID_SPEC', 'Spend policy and balance inputs must be nonnegative.');
  if (policy.paused) throw new DomainError('POLICY_DENIED', 'Spending is paused.');
  if (request.network !== policy.network || request.asset !== policy.asset || !policy.allowedRecipients.includes(request.recipient))
    throw new DomainError('POLICY_DENIED', 'Network, asset or recipient is not allowed.');
  if (request.amount <= 0n || request.amount > policy.perJobCap || request.daySpent + request.amount > policy.dailyCap)
    throw new DomainError('BUDGET_EXCEEDED', 'Spend exceeds policy limits.');
  if (request.confirmedBalance - request.activeReservations - request.amount < policy.reserveFloor)
    throw new DomainError('BUDGET_EXCEEDED', 'Reserve floor would be breached.');
  if (request.amount > policy.approvalThreshold && request.approvedPolicyVersion !== policy.version)
    throw new DomainError('POLICY_DENIED', 'Current policy approval is required.');
  return { policyVersion: policy.version, reservedAmount: request.amount };
}

export type JobState = 'REQUESTED' | 'QUOTED' | 'REJECTED' | 'PAYMENT_PENDING' | 'PAID' | 'QUEUED' | 'RUNNING' | 'VERIFYING' | 'RETRYING' | 'ATTESTING' | 'ANCHOR_PENDING' | 'DELIVERED' | 'FAILED' | 'REFUND_PENDING' | 'REFUNDED' | 'EXPIRED';
const transitions: Record<JobState, readonly JobState[]> = {
  REQUESTED: ['QUOTED', 'REJECTED'], QUOTED: ['PAYMENT_PENDING', 'EXPIRED'], REJECTED: [],
  PAYMENT_PENDING: ['PAID', 'EXPIRED'], PAID: ['QUEUED', 'REFUND_PENDING'], QUEUED: ['RUNNING'],
  RUNNING: ['VERIFYING', 'FAILED'], VERIFYING: ['RETRYING', 'ATTESTING', 'FAILED'],
  RETRYING: ['VERIFYING', 'FAILED'], ATTESTING: ['ANCHOR_PENDING', 'DELIVERED', 'FAILED'],
  ANCHOR_PENDING: ['DELIVERED'], DELIVERED: [], FAILED: ['REFUND_PENDING'],
  REFUND_PENDING: ['REFUNDED'], REFUNDED: [], EXPIRED: [],
};
export function transition(from: JobState, to: JobState): JobState {
  if (!transitions[from].includes(to)) throw new DomainError('POLICY_DENIED', `Invalid job transition: ${from} to ${to}.`);
  return to;
}
