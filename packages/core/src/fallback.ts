import { DomainError } from './index.ts';
import { authorizeSpend, type SpendPolicy } from './policy.ts';
import { verifyProviderQuote, type ProviderIdentity } from './provider-evidence.ts';

export type FallbackReason = 'DISAGREEMENT' | 'INCONCLUSIVE' | 'PROVIDER_UNAVAILABLE' | 'PROVIDER_INVALID';
export type FallbackCandidate = { identity: ProviderIdentity; signedQuote: unknown };
export type FallbackDecision =
  | { status: 'SELECTED'; providerName: string; providerQuoteId: string; providerQuoteHash: string;
      priceAtomic: string; remainingAfterAtomic: string; policyVersion: number; affiliation: ProviderIdentity['affiliation'] }
  | { status: 'DECLINED'; code: 'ATTEMPT_LIMIT' | 'NO_ELIGIBLE_ALTERNATE' | 'BUDGET_EXCEEDED' | 'POLICY_DENIED' };

/** Pure, deterministic decision. The caller must still reserve funds transactionally
 * and bind a confirmed payment before asking the alternate to execute. */
export function selectFallback(input: {
  reason: FallbackReason; jobSpecHash: string; now: Date;
  attemptedProviders: readonly string[]; maxAttempts: number;
  maxProviderSpendAtomic: bigint; committedProviderSpendAtomic: bigint;
  candidates: readonly FallbackCandidate[]; policy: SpendPolicy;
  daySpentAtomic: bigint; activeReservationsAtomic: bigint; confirmedBalanceAtomic: bigint;
  approvedPolicyVersion?: number;
}): FallbackDecision {
  if (!Number.isInteger(input.maxAttempts) || input.maxAttempts < 1 || input.maxAttempts > 3 ||
      input.attemptedProviders.length < 1 || input.attemptedProviders.length > 3 ||
      input.maxProviderSpendAtomic < 0n || input.committedProviderSpendAtomic < 0n ||
      input.committedProviderSpendAtomic > input.maxProviderSpendAtomic ||
      input.candidates.length > 20 || !Number.isFinite(input.now.getTime()))
    throw new DomainError('INVALID_SPEC', 'Invalid fallback budget or attempt bounds.');
  if (new Set(input.attemptedProviders).size !== input.attemptedProviders.length)
    throw new DomainError('INVALID_SPEC', 'A provider cannot be counted twice as a distinct attempt.');
  if (input.attemptedProviders.length >= input.maxAttempts) return { status: 'DECLINED', code: 'ATTEMPT_LIMIT' };
  const tried = new Set(input.attemptedProviders);
  const valid = input.candidates.flatMap(candidate => {
    if (tried.has(candidate.identity.name)) return [];
    try {
      const verified = verifyProviderQuote(candidate.signedQuote, {
        identity: candidate.identity, jobSpecHash: input.jobSpecHash, now: input.now,
      });
      if (verified.payload.network !== input.policy.network || verified.payload.asset !== input.policy.asset) return [];
      return [{ candidate, verified, price: BigInt(verified.payload.priceAtomic) }];
    } catch (error) {
      if (error instanceof DomainError) return [];
      throw error;
    }
  }).sort((a, b) => a.price < b.price ? -1 : a.price > b.price ? 1 :
    a.candidate.identity.name.localeCompare(b.candidate.identity.name));
  if (valid.length === 0) return { status: 'DECLINED', code: 'NO_ELIGIBLE_ALTERNATE' };
  let budgetDenied = false;
  let policyDenied = false;
  for (const item of valid) {
    if (input.committedProviderSpendAtomic + item.price > input.maxProviderSpendAtomic) {
      budgetDenied = true;
      continue;
    }
    try {
      authorizeSpend(input.policy, { network: item.verified.payload.network, asset: item.verified.payload.asset,
        recipient: item.verified.payload.payTo, amount: item.price,
        daySpent: input.daySpentAtomic, activeReservations: input.activeReservationsAtomic,
        confirmedBalance: input.confirmedBalanceAtomic,
        approvedPolicyVersion: input.approvedPolicyVersion });
    } catch (error) {
      if (error instanceof DomainError && error.code === 'BUDGET_EXCEEDED') { budgetDenied = true; continue; }
      if (error instanceof DomainError && error.code === 'POLICY_DENIED') { policyDenied = true; continue; }
      throw error;
    }
    return { status: 'SELECTED', providerName: item.verified.payload.providerName,
      providerQuoteId: item.verified.payload.quoteId, providerQuoteHash: item.verified.payloadHash,
      priceAtomic: item.verified.payload.priceAtomic,
      remainingAfterAtomic: (input.maxProviderSpendAtomic - input.committedProviderSpendAtomic - item.price).toString(),
      policyVersion: input.policy.version, affiliation: item.verified.payload.affiliation };
  }
  return { status: 'DECLINED', code: budgetDenied ? 'BUDGET_EXCEEDED' : policyDenied ? 'POLICY_DENIED' : 'NO_ELIGIBLE_ALTERNATE' };
}
