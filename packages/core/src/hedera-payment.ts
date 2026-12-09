import { DomainError } from './index.ts';

const accountPattern = /^\d+\.\d+\.\d+$/;
const transactionPattern = /^\d+\.\d+\.\d+-\d+-\d+$/;
const consensusPattern = /^\d+\.\d+$/;
const amountPattern = /^[1-9]\d*$/;

export type HbarTransferExpectation = {
  network: 'hedera:testnet'; asset: '0.0.0'; transactionId: string;
  transferIndex: number; payer: string; payee: string; amountAtomic: string;
  feePayer?: string;
};

export type HbarTransferInspection =
  | { state: 'CONFIRMED'; transactionId: string; transferIndex: number; consensusTimestamp: string; payer: string; payee: string; amountAtomic: string; mirrorUrl: string }
  | { state: 'INVALID' | 'UNAVAILABLE' };

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function validExpectation(expected: HbarTransferExpectation) {
  if (expected.network !== 'hedera:testnet' || expected.asset !== '0.0.0' ||
    !transactionPattern.test(expected.transactionId) || !accountPattern.test(expected.payer) ||
    !accountPattern.test(expected.payee) || expected.payer === expected.payee ||
    (expected.feePayer !== undefined && (!accountPattern.test(expected.feePayer) ||
      expected.feePayer === expected.payer || expected.feePayer === expected.payee)) ||
    !Number.isSafeInteger(expected.transferIndex) || expected.transferIndex < 0 ||
    !amountPattern.test(expected.amountAtomic))
    throw new DomainError('INVALID_SPEC', 'Invalid native HBAR transfer expectation.');
}

// Mirror JSON int64 amounts are decoded as JS numbers. Reject values beyond
// Number.MAX_SAFE_INTEGER instead of rounding a financial amount.
export function parseHbarTransferResponse(value: unknown, expected: HbarTransferExpectation,
  mirrorUrl: string): HbarTransferInspection {
  validExpectation(expected);
  const payload = record(value);
  const transactions = payload?.transactions;
  if (!Array.isArray(transactions) || transactions.length === 0 || transactions.length > 20) return { state: 'INVALID' };
  const candidates = transactions.map(record).filter((tx): tx is Record<string, unknown> =>
    tx !== null && tx.transaction_id === expected.transactionId && tx.name === 'CRYPTOTRANSFER' && tx.nonce === 0 && tx.scheduled === false);
  if (candidates.length !== 1) return { state: 'INVALID' };
  const tx = candidates[0]!;
  if (tx.result !== 'SUCCESS' || typeof tx.consensus_timestamp !== 'string' ||
    !consensusPattern.test(tx.consensus_timestamp) ||
    !Array.isArray(tx.transfers) || tx.transfers.length < 2 || tx.transfers.length > 100 ||
    !Array.isArray(tx.token_transfers) || tx.token_transfers.length !== 0) return { state: 'INVALID' };
  const transfers = tx.transfers.map(record);
  if (transfers.some(row => !row || !accountPattern.test(String(row.account)) ||
    typeof row.amount !== 'number' || !Number.isSafeInteger(row.amount) || row.amount === 0 ||
    row.is_approval !== false)) return { state: 'INVALID' };
  const rows = transfers as Record<string, unknown>[];
  const payeeRows = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.account === expected.payee);
  const payerRows = rows.filter(row => row.account === expected.payer);
  if (payeeRows.length !== 1 || payerRows.length !== 1 || payeeRows[0]!.index !== expected.transferIndex ||
    BigInt(payeeRows[0]!.row.amount as number) !== BigInt(expected.amountAtomic) ||
    BigInt(payerRows[0]!.amount as number) !== -BigInt(expected.amountAtomic)) return { state: 'INVALID' };
  const otherRows = rows.filter(row => row.account !== expected.payer && row.account !== expected.payee);
  if (expected.feePayer) {
    const sponsoredDebit = otherRows.filter(row => row.account === expected.feePayer);
    const feeCredits = otherRows.filter(row => row.account !== expected.feePayer);
    if (otherRows.length !== 2 || sponsoredDebit.length !== 1 || feeCredits.length !== 1 ||
      (sponsoredDebit[0]!.amount as number) >= 0 ||
      (feeCredits[0]!.amount as number) !== -(sponsoredDebit[0]!.amount as number)) return { state: 'INVALID' };
  } else if (otherRows.length !== 0) return { state: 'INVALID' };
  const sum = rows.reduce((total, row) => total + BigInt(row.amount as number), 0n);
  if (sum !== 0n) return { state: 'INVALID' };
  return { state: 'CONFIRMED', transactionId: expected.transactionId,
    transferIndex: expected.transferIndex, consensusTimestamp: tx.consensus_timestamp,
    payer: expected.payer, payee: expected.payee, amountAtomic: expected.amountAtomic, mirrorUrl };
}

async function boundedJson(response: Response): Promise<unknown> {
  if (!response.body) throw new Error('Missing mirror response body.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 131_072) throw new Error('Mirror transaction response exceeds limit.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

export async function inspectHbarTransfer(expected: HbarTransferExpectation, mirrorBase: string,
  request: typeof fetch = fetch): Promise<HbarTransferInspection> {
  validExpectation(expected);
  let url: URL;
  try {
    const base = new URL(mirrorBase);
    if (base.protocol !== 'https:' || base.hostname !== 'testnet.mirrornode.hedera.com' ||
      base.port || base.username || base.password || base.search || base.hash || base.pathname !== '/')
      throw new Error('Unsupported mirror endpoint.');
    url = new URL(`/api/v1/transactions/${expected.transactionId}`, base);
  } catch { return { state: 'UNAVAILABLE' }; }
  try {
    const response = await request(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) return { state: 'UNAVAILABLE' };
    return parseHbarTransferResponse(await boundedJson(response), expected, url.toString());
  } catch { return { state: 'UNAVAILABLE' }; }
}
