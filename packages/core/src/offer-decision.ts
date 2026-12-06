import { DomainError, price, type CostModel } from './index.ts';
import { authorizeSpend, type SpendPolicy } from './policy.ts';
import { verifyProviderQuote, type ProviderIdentity } from './provider-evidence.ts';

export type OfferDecisionInput = {
  signedProviderQuote: unknown;
  providerIdentity: ProviderIdentity;
  jobSpecHash: string;
  now: Date;
  costs: Omit<CostModel, 'verifier'>;
  customerMaxAtomic: bigint;
  policy: SpendPolicy;
  daySpentAtomic: bigint;
  activeReservationsAtomic: bigint;
  confirmedBalanceAtomic: bigint;
};

// A deterministic decision over a verified live offer. This does not issue a
// customer quote, create a reservation, or authorize a chain transaction.
export function evaluateProviderOffer(input: OfferDecisionInput) {
  const verified = verifyProviderQuote(input.signedProviderQuote, {
    identity: input.providerIdentity,
    jobSpecHash: input.jobSpecHash,
    now: input.now,
  });
  const { payload } = verified;
  const costParts = [input.costs.compute, input.costs.inference, input.costs.fees, input.costs.contingency, input.costs.minimumProfit];
  if (costParts.some(part => part < 0n) || input.customerMaxAtomic < 0n) throw new DomainError('INVALID_SPEC', 'Economic inputs must be nonnegative atomic units.');
  const providerPrice = BigInt(payload.priceAtomic);
  const estimate = price({ ...input.costs, verifier: providerPrice }, input.customerMaxAtomic);
  const bound = {
    providerName: payload.providerName,
    providerQuoteId: payload.quoteId,
    providerQuoteHash: verified.payloadHash,
    jobSpecHash: payload.jobSpecHash,
    network: payload.network,
    asset: payload.asset,
    payTo: payload.payTo,
    providerExpiresAt: payload.expiresAt,
    affiliation: payload.affiliation,
    providerPriceAtomic: payload.priceAtomic,
    estimatedCostAtomic: estimate.estimatedCostUnits,
    minimumCustomerPriceAtomic: estimate.minimumPriceUnits,
    projectedMarginAtomic: estimate.projectedMarginUnits,
  };
  if (!estimate.accepted) return { status: 'DECLINED' as const, code: 'UNPROFITABLE' as const, ...bound };
  try {
    authorizeSpend(input.policy, {
      network: payload.network,
      asset: payload.asset,
      recipient: payload.payTo,
      amount: providerPrice,
      daySpent: input.daySpentAtomic,
      activeReservations: input.activeReservationsAtomic,
      confirmedBalance: input.confirmedBalanceAtomic,
    });
  } catch (error) {
    if (error instanceof DomainError && (error.code === 'POLICY_DENIED' || error.code === 'BUDGET_EXCEEDED')) {
      return { status: 'DECLINED' as const, code: error.code as 'POLICY_DENIED' | 'BUDGET_EXCEEDED', ...bound };
    }
    throw error;
  }
  return { status: 'ACCEPTABLE' as const, ...bound, reservedProviderSpendAtomic: payload.priceAtomic, policyVersion: input.policy.version };
}
