import { signerFromPkcs8, verifyReceipt } from '../../../../../../packages/core/src/index';
import { verifyHcsAnchor } from '../../../../../../packages/core/src/hcs';

export async function POST(request: Request) {
  try {
    const expected = process.env.RECEIPT_SIGNING_PRIVATE_KEY ? signerFromPkcs8(process.env.RECEIPT_SIGNING_PRIVATE_KEY).publicKey : undefined;
    const receipt = await request.json();
    const result = verifyReceipt(receipt, expected);
    const chain = result.integrity === 'VALID' && process.env.HEDERA_HCS_TOPIC_ID && process.env.HEDERA_MIRROR_NODE_URL ? await verifyHcsAnchor(receipt, process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL) : 'UNAVAILABLE';
    return Response.json({ ...result, chain });
  } catch { return Response.json({ integrity: 'INVALID', signerIdentity: 'UNAVAILABLE', chain: 'UNAVAILABLE', reproducibility: 'NOT_CHECKED', independence: 'NOT_CLAIMED' }); }
}
