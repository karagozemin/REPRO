import { describe, expect, it } from 'vitest';
import { parseHbarTransferResponse, type HbarTransferExpectation } from './hedera-payment.js';

const expected: HbarTransferExpectation = { network: 'hedera:testnet', asset: '0.0.0',
  transactionId: '0.0.2-1796570884-315623817', transferIndex: 1,
  payer: '0.0.2', payee: '0.0.11764517', amountAtomic: '100000000000' };
const mirrorUrl = `https://testnet.mirrornode.hedera.com/api/v1/transactions/${expected.transactionId}`;
const synthetic = () => ({ transactions: [{ transaction_id: expected.transactionId, name: 'CRYPTOTRANSFER',
  nonce: 0, scheduled: false, result: 'SUCCESS', consensus_timestamp: '1796570890.502737104',
  transfers: [{ account: expected.payer, amount: -100000000000, is_approval: false },
    { account: expected.payee, amount: 100000000000, is_approval: false }], token_transfers: [] }] });

describe('synthetic Hedera HBAR mirror response validation', () => {
  it('accepts only an exact successful single-debtor transfer', () => {
    expect(parseHbarTransferResponse(synthetic(), expected, mirrorUrl).state).toBe('CONFIRMED');
    expect(parseHbarTransferResponse(synthetic(), { ...expected, amountAtomic: '99999999999' }, mirrorUrl).state).toBe('INVALID');
    expect(parseHbarTransferResponse(synthetic(), { ...expected, transferIndex: 0 }, mirrorUrl).state).toBe('INVALID');
    expect(parseHbarTransferResponse(synthetic(), { ...expected, payer: '0.0.3' }, mirrorUrl).state).toBe('INVALID');
  });

  it('rejects fee-only, failed, ambiguous and rounded transactions', () => {
    const value = synthetic();
    value.transactions[0]!.name = 'CONSENSUSCREATETOPIC';
    expect(parseHbarTransferResponse(value, expected, mirrorUrl).state).toBe('INVALID');
    value.transactions[0]!.name = 'CRYPTOTRANSFER';
    value.transactions[0]!.result = 'FAIL';
    expect(parseHbarTransferResponse(value, expected, mirrorUrl).state).toBe('INVALID');
    value.transactions[0]!.result = 'SUCCESS';
    value.transactions[0]!.transfers[1]!.amount = Number.MAX_SAFE_INTEGER + 1;
    expect(parseHbarTransferResponse(value, expected, mirrorUrl).state).toBe('INVALID');
    value.transactions[0]!.transfers[1]!.amount = 100000000000;
    value.transactions[0]!.transfers.push({ account: '0.0.3', amount: -1, is_approval: false });
    expect(parseHbarTransferResponse(value, expected, mirrorUrl).state).toBe('INVALID');
  });

  it('accepts only an exact sponsored x402 transfer with a separate fee debit and credit', () => {
    const sponsored = { transactions: [{ transaction_id: expected.transactionId,
      name: 'CRYPTOTRANSFER', nonce: 0, scheduled: false, result: 'SUCCESS',
      consensus_timestamp: '1796570890.502737104', token_transfers: [],
      transfers: [
        { account: '0.0.802', amount: 414250, is_approval: false },
        { account: '0.0.7162784', amount: -414250, is_approval: false },
        { account: expected.payer, amount: -100000000000, is_approval: false },
        { account: expected.payee, amount: 100000000000, is_approval: false },
      ] }] };
    const sponsoredExpected = { ...expected, transferIndex: 3, feePayer: '0.0.7162784' };
    expect(parseHbarTransferResponse(sponsored, sponsoredExpected, mirrorUrl).state).toBe('CONFIRMED');
    expect(parseHbarTransferResponse(sponsored, { ...sponsoredExpected, feePayer: '0.0.9' }, mirrorUrl).state).toBe('INVALID');
    sponsored.transactions[0]!.transfers[1]!.amount = -414251;
    expect(parseHbarTransferResponse(sponsored, sponsoredExpected, mirrorUrl).state).toBe('INVALID');
  });
});
