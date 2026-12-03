import { verifyReceipt } from '../../../../../../packages/core/src/index';

export async function POST(request: Request) {
  try { return Response.json(verifyReceipt(await request.json())); }
  catch { return Response.json({ integrity: 'INVALID', chain: 'UNAVAILABLE', reproducibility: 'NOT_CHECKED', independence: 'NOT_CLAIMED' }); }
}
