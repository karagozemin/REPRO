import { timingSafeEqual } from 'node:crypto';
import { readTreasuryState } from '../../../../../../packages/core/src/treasury';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store, private', Vary: 'Authorization' };

export async function GET(request: Request) {
  const expected = process.env.OPERATOR_AUTH_SECRET;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!expected || !process.env.DATABASE_URL) return Response.json({ code: 'UNAVAILABLE', message: 'Treasury data source is not configured.' }, { status: 503, headers });
  const actual = Buffer.from(supplied);
  const wanted = Buffer.from(expected);
  if (actual.length !== wanted.length || !timingSafeEqual(actual, wanted)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers });
  try {
    return Response.json(await readTreasuryState(process.env.DATABASE_URL), { headers });
  } catch {
    return Response.json({ code: 'UNAVAILABLE', message: 'Hosted treasury records are unavailable; no values substituted.' }, { status: 503, headers });
  }
}
