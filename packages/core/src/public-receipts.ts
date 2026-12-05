import ownedFixture from '../../../evidence/owned-fixture-hcs-2026-12-07.json';
import remotePass from '../../../evidence/remote-pass-hcs-receipt-2026-12-07.json';
import trustRoot from '../../../docs/receipt-trust-roots.json';
import { verifyReceipt, type Receipt } from './index.ts';
import { verifyHcsAnchor } from './hcs.ts';

// These are published, immutable evidence artifacts, not generated demo records.
const published = [
  { title: 'Owned fixture · PASS', receipt: ownedFixture as Receipt },
  { title: 'Pinned repository in E2B · PASS', receipt: remotePass as Receipt },
] as const;

export function findPublishedReceipt(id: string) {
  return published.find(item => item.receipt.payload.receiptId === id) ?? null;
}

export async function inspectPublishedReceipt(item: (typeof published)[number], topicId?: string, mirrorBase?: string, request: typeof fetch = fetch) {
  const receipt = item.receipt;
  const signed = verifyReceipt(receipt, trustRoot.publicKey);
  if (signed.integrity !== 'VALID' || signed.signerIdentity !== 'MATCHED') throw new Error('Published receipt failed signature or signer verification.');
  // Public chain claims must use the expected Hedera testnet mirror and topic.
  const chain = topicId === trustRoot.hcsTopicId && mirrorBase === trustRoot.mirrorNodeUrl
    ? await verifyHcsAnchor(receipt, topicId, mirrorBase, request)
    : 'UNAVAILABLE';
  return {
    id: receipt.payload.receiptId,
    title: item.title,
    mode: receipt.payload.mode,
    verdict: receipt.payload.verdict,
    issuedAt: receipt.payload.issuedAt,
    payloadHash: receipt.payloadHash,
    integrity: signed.integrity,
    signerIdentity: signed.signerIdentity,
    chain,
    reproducibility: signed.reproducibility,
    independence: signed.independence,
  };
}

export async function listPublishedReceipts(topicId?: string, mirrorBase?: string, request: typeof fetch = fetch) {
  return Promise.all(published.map(item => inspectPublishedReceipt(item, topicId, mirrorBase, request)));
}
