import { DomainError } from './index.js';

export type ConfirmedTransfer = {
  network: string; asset: string; txId: string; transferIndex: number;
  amount: bigint; kind: 'CUSTOMER_RECEIPT' | 'OWNER_FUNDING' | 'PROVIDER_PAYMENT' | 'REFUND';
  affiliation: 'EXTERNAL' | 'SAME_OPERATOR' | 'UNKNOWN';
  customerControlVerified?: boolean; originalTxId?: string;
};
export type ActualCost = { network: string; asset: string; sourceId: string; amount: bigint; kind: 'COMPUTE' | 'INFERENCE' | 'NETWORK_FEE' | 'OTHER'; paidByOperator: boolean };

export function summarizeAsset(network: string, asset: string, transfers: readonly ConfirmedTransfer[], costs: readonly ActualCost[]) {
  const seen = new Set<string>();
  const receipts = new Map<string, bigint>();
  const refunded = new Map<string, bigint>();
  let externalRevenue = 0n, refunds = 0n, agentProviderSpend = 0n, externalProviderCost = 0n, directCosts = 0n, ownerFunding = 0n;
  for (const transfer of transfers) {
    if (transfer.network !== network || transfer.asset !== asset) throw new DomainError('INVALID_SPEC', 'Mixed assets or networks cannot be summed.');
    if (transfer.amount <= 0n || !transfer.txId || transfer.transferIndex < 0) throw new DomainError('INVALID_SPEC', 'Invalid confirmed transfer.');
    const identity = `${network}:${transfer.txId}:${transfer.transferIndex}`;
    if (seen.has(identity)) throw new DomainError('PAYMENT_MISMATCH', 'Duplicate confirmed transfer.');
    seen.add(identity);
    if (transfer.kind === 'CUSTOMER_RECEIPT') {
      if (transfer.affiliation === 'EXTERNAL' && transfer.customerControlVerified) { externalRevenue += transfer.amount; receipts.set(transfer.txId, (receipts.get(transfer.txId) ?? 0n) + transfer.amount); }
    } else if (transfer.kind === 'REFUND') {
      if (!transfer.originalTxId) throw new DomainError('PAYMENT_MISMATCH', 'Refund lacks an original receipt reference.');
      refunds += transfer.amount;
      refunded.set(transfer.originalTxId, (refunded.get(transfer.originalTxId) ?? 0n) + transfer.amount);
    } else if (transfer.kind === 'PROVIDER_PAYMENT') {
      agentProviderSpend += transfer.amount;
      if (transfer.affiliation !== 'SAME_OPERATOR') externalProviderCost += transfer.amount;
    } else if (transfer.kind === 'OWNER_FUNDING') ownerFunding += transfer.amount;
  }
  for (const [originalTxId, amount] of refunded) {
    const original = receipts.get(originalTxId);
    if (original === undefined || amount > original) throw new DomainError('PAYMENT_MISMATCH', 'Refund lacks sufficient eligible original receipt.');
  }
  const costSources = new Set<string>();
  for (const cost of costs) {
    if (cost.network !== network || cost.asset !== asset || cost.amount < 0n || costSources.has(cost.sourceId)) throw new DomainError('INVALID_SPEC', 'Invalid or duplicate actual cost.');
    costSources.add(cost.sourceId);
    directCosts += cost.amount;
  }
  const netRevenue = externalRevenue - refunds;
  return { network, asset, externalRevenueAtomic: externalRevenue.toString(), refundsAtomic: refunds.toString(), netRevenueAtomic: netRevenue.toString(), agentProviderSpendAtomic: agentProviderSpend.toString(), consolidatedDirectCostAtomic: (externalProviderCost + directCosts).toString(), realizedContributionAtomic: (netRevenue - externalProviderCost - directCosts).toString(), ownerFundingAtomic: ownerFunding.toString() };
}
