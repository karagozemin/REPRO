import { describe, expect, it } from 'vitest';
import { summarizeAsset, type ConfirmedTransfer } from './ledger.js';

describe('economic integrity', () => {
  const base = { network: 'hedera:testnet', asset: '0.0.0' };
  const transfers: ConfirmedTransfer[] = [
    { ...base, txId: 'fund', transferIndex: 0, amount: 1000n, kind: 'OWNER_FUNDING', affiliation: 'SAME_OPERATOR' },
    { ...base, txId: 'self', transferIndex: 0, amount: 100n, kind: 'CUSTOMER_RECEIPT', affiliation: 'SAME_OPERATOR', customerControlVerified: false },
    { ...base, txId: 'sale', transferIndex: 0, amount: 200n, kind: 'CUSTOMER_RECEIPT', affiliation: 'EXTERNAL', customerControlVerified: true },
    { ...base, txId: 'affiliate', transferIndex: 0, amount: 50n, kind: 'PROVIDER_PAYMENT', affiliation: 'SAME_OPERATOR' },
    { ...base, txId: 'external-provider', transferIndex: 0, amount: 30n, kind: 'PROVIDER_PAYMENT', affiliation: 'EXTERNAL' },
    { ...base, txId: 'refund', transferIndex: 0, amount: 20n, kind: 'REFUND', affiliation: 'EXTERNAL', originalTxId: 'sale' },
  ];
  it('separates external revenue, funding, internal spend and actual costs', () => {
    expect(summarizeAsset(base.network, base.asset, transfers, [{ ...base, sourceId: 'compute-bill', amount: 10n, kind: 'COMPUTE', paidByOperator: true }])).toMatchObject({ externalRevenueAtomic: '200', refundsAtomic: '20', netRevenueAtomic: '180', agentProviderSpendAtomic: '80', consolidatedDirectCostAtomic: '40', realizedContributionAtomic: '140', ownerFundingAtomic: '1000' });
  });
  it('rejects replay, unbound refunds and mixed assets', () => {
    expect(() => summarizeAsset(base.network, base.asset, [...transfers, transfers[0]!], [])).toThrow();
    expect(() => summarizeAsset(base.network, base.asset, [{ ...transfers[5]!, originalTxId: 'missing' }], [])).toThrow();
    expect(() => summarizeAsset(base.network, base.asset, [{ ...transfers[0]!, asset: '0.0.1' }], [])).toThrow();
  });
});
