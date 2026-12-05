import { listPublishedReceipts } from '../../../../../packages/core/src/public-receipts';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const receipts = await listPublishedReceipts(process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL);
    return Response.json({ receipts }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ code: 'EVIDENCE_UNAVAILABLE', message: 'Published evidence could not be verified.' }, { status: 503 });
  }
}
