import { readTreasuryState } from '../../../../../../packages/core/src/treasury';
import { operatorAuthorized, privateHeaders } from '../../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const expected = process.env.OPERATOR_AUTH_SECRET;
  if (!expected || !process.env.DATABASE_URL) return Response.json({ code: 'UNAVAILABLE', message: 'Treasury data source is not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, expected)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  try {
    return Response.json(await readTreasuryState(process.env.DATABASE_URL), { headers: privateHeaders });
  } catch {
    return Response.json({ code: 'UNAVAILABLE', message: 'Hosted treasury records are unavailable; no values substituted.' }, { status: 503, headers: privateHeaders });
  }
}
