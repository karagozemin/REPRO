import transfer from '../../../../../../evidence/x402-affiliated-transfer-2026-12-09.json';
import anchor from '../../../../../../evidence/x402-affiliated-hcs-2026-12-09.json';
import { canonical, digest } from '../../../../../../packages/core/src/index';
import { inspectHbarTransfer } from '../../../../../../packages/core/src/hedera-payment';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const mirrorRaw = process.env.HEDERA_MIRROR_NODE_URL;
  const configuredTopic = process.env.HEDERA_HCS_TOPIC_ID;
  if (!mirrorRaw || configuredTopic !== anchor.anchor.topicId)
    return Response.json({ code: 'CHAIN_UNAVAILABLE' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  try {
    const base = new URL(mirrorRaw);
    if (base.protocol !== 'https:' || base.hostname !== 'testnet.mirrornode.hedera.com' ||
        base.pathname !== '/' || base.port || base.username || base.password || base.search || base.hash)
      throw new Error('Mirror boundary invalid.');
    if (transfer.classification !== 'SAME_OPERATOR_INTERNAL_TRANSFER' || transfer.customerRevenue !== false ||
        transfer.paidVerificationJob !== false || anchor.event.classification !== 'INTERNAL_TRANSFER' ||
        anchor.event.transferTransactionId !== transfer.transactionId ||
        anchor.event.evidenceHash !== digest(canonical(transfer)) ||
        anchor.eventHash !== digest(canonical(anchor.event))) throw new Error('Pinned evidence differs.');
    const inspected = await inspectHbarTransfer({ network: 'hedera:testnet', asset: '0.0.0',
      transactionId: transfer.transactionId, transferIndex: transfer.mirror.transferIndex,
      payer: transfer.payer, payee: transfer.payee, amountAtomic: transfer.amountAtomic,
      feePayer: transfer.feePayer }, mirrorRaw);
    if (inspected.state !== 'CONFIRMED' || inspected.consensusTimestamp !== transfer.mirror.consensusTimestamp)
      throw new Error('Transfer not confirmed.');
    const messageUrl = new URL(`/api/v1/topics/${anchor.anchor.topicId}/messages/${anchor.anchor.sequenceNumber}`, base);
    const anchorTxUrl = new URL(`/api/v1/transactions/${anchor.anchor.transactionId}`, base);
    const [messageResponse, txResponse] = await Promise.all([
      fetch(messageUrl, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) }),
      fetch(anchorTxUrl, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) }),
    ]);
    if (!messageResponse.ok || !txResponse.ok) throw new Error('HCS mirror unavailable.');
    const message = await messageResponse.json() as { topic_id?: string; sequence_number?: number; consensus_timestamp?: string; message?: string };
    const transactions = await txResponse.json() as { transactions?: Array<{ transaction_id?: string; name?: string; entity_id?: string; result?: string; consensus_timestamp?: string }> };
    const hcsTx = transactions.transactions?.find(item => item.transaction_id === anchor.anchor.transactionId &&
      item.name === 'CONSENSUSSUBMITMESSAGE' && item.entity_id === anchor.anchor.topicId && item.result === 'SUCCESS');
    if (!hcsTx || message.topic_id !== anchor.anchor.topicId ||
        message.sequence_number !== anchor.anchor.sequenceNumber ||
        message.consensus_timestamp !== anchor.anchor.consensusTimestamp ||
        hcsTx.consensus_timestamp !== anchor.anchor.consensusTimestamp ||
        Buffer.from(message.message ?? '', 'base64').toString('utf8') !== canonical(anchor.event))
      throw new Error('HCS commitment not confirmed.');
    return Response.json({ status: 'CONFIRMED', classification: 'SAME_OPERATOR_INTERNAL_TRANSFER',
      customerRevenue: false, paidVerificationJob: false, network: 'hedera:testnet', asset: '0.0.0',
      payer: transfer.payer, payee: transfer.payee, feePayer: transfer.feePayer,
      amountAtomic: transfer.amountAtomic, transactionId: transfer.transactionId,
      transferUrl: inspected.mirrorUrl, transferConsensusTimestamp: inspected.consensusTimestamp,
      topicId: anchor.anchor.topicId, sequenceNumber: anchor.anchor.sequenceNumber,
      hcsTransactionId: anchor.anchor.transactionId, messageUrl: messageUrl.toString(),
      hcsTransactionUrl: anchorTxUrl.toString(), eventHash: anchor.eventHash,
      observedAt: new Date().toISOString() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ code: 'CHAIN_UNAVAILABLE', message: 'Affiliated x402 transfer or HCS event could not be confirmed live.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
