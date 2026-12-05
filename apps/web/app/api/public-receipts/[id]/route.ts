import { findPublishedReceipt, inspectPublishedReceipt } from '../../../../../../packages/core/src/public-receipts';

export const dynamic = 'force-dynamic';
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const item = findPublishedReceipt(id);
  if (!item) return Response.json({ code: 'NOT_FOUND', message: 'No published receipt has this ID.' }, { status: 404 });
  try {
    const verification = await inspectPublishedReceipt(item, process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL);
    return Response.json({ receipt: item.receipt, verification }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ code: 'EVIDENCE_UNAVAILABLE', message: 'Published evidence could not be verified.' }, { status: 503 });
  }
}
