import { canonical, type Receipt, verifyReceipt } from './index.ts';

export function receiptAnchorMessage(receipt: Receipt) {
  const event = receipt.payload.mode === 'OWNED_FIXTURE' ? 'OWNED_FIXTURE_RECEIPT' : 'REMOTE_PUBLIC_REPO_RECEIPT';
  return canonical({ schemaVersion: '1.0', event, receiptId: receipt.payload.receiptId, receiptHash: receipt.payloadHash });
}

export const fixtureAnchorMessage = receiptAnchorMessage;

export async function verifyHcsAnchor(value: unknown, topicId: string, mirrorBase: string, request: typeof fetch = fetch): Promise<'CONFIRMED' | 'INVALID' | 'UNAVAILABLE'> {
  const receipt = value as Receipt;
  if (!receipt?.anchor) return 'UNAVAILABLE';
  const anchor = receipt.anchor;
  if (verifyReceipt(receipt).integrity !== 'VALID' || anchor.network !== 'hedera:testnet' || anchor.topicId !== topicId || !/^\d+\.\d+\.\d+$/.test(topicId) || !Number.isSafeInteger(anchor.sequenceNumber) || anchor.sequenceNumber < 1 || !/^\d+\.\d+\.\d+-\d+-\d+$/.test(anchor.transactionId) || !/^\d+\.\d+$/.test(anchor.consensusTimestamp)) return 'INVALID';
  try {
    const base = new URL(mirrorBase);
    if (base.protocol !== 'https:') return 'UNAVAILABLE';
    const [messageResponse, txResponse] = await Promise.all([
      request(new URL(`/api/v1/topics/${topicId}/messages/${anchor.sequenceNumber}`, base), { signal: AbortSignal.timeout(8000), cache: 'no-store' }),
      request(new URL(`/api/v1/transactions/${anchor.transactionId}`, base), { signal: AbortSignal.timeout(8000), cache: 'no-store' }),
    ]);
    if (messageResponse.status === 404 || txResponse.status === 404) return 'UNAVAILABLE';
    if (!messageResponse.ok || !txResponse.ok) return 'UNAVAILABLE';
    const message = await messageResponse.json() as { message?: string; topic_id?: string; sequence_number?: number; consensus_timestamp?: string };
    const transactions = await txResponse.json() as { transactions?: Array<{ name?: string; entity_id?: string; result?: string; transaction_id?: string; consensus_timestamp?: string }> };
    const tx = transactions.transactions?.find(t => t.name === 'CONSENSUSSUBMITMESSAGE' && t.entity_id === topicId && t.result === 'SUCCESS' && t.transaction_id === anchor.transactionId);
    if (!tx || message.topic_id !== topicId || message.sequence_number !== anchor.sequenceNumber || message.consensus_timestamp !== anchor.consensusTimestamp || tx.consensus_timestamp !== anchor.consensusTimestamp) return 'INVALID';
    return Buffer.from(message.message ?? '', 'base64').toString('utf8') === receiptAnchorMessage(receipt) ? 'CONFIRMED' : 'INVALID';
  } catch { return 'UNAVAILABLE'; }
}
