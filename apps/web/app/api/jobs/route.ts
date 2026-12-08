import { DomainError } from '../../../../../packages/core/src/index';
import { readJobPage } from '../../../../../packages/core/src/jobs-read';
import { operatorAuthorized, privateHeaders } from '../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request) {
  const secret = process.env.OPERATOR_AUTH_SECRET;
  const database = process.env.DATABASE_URL;
  if (!secret || !database) return Response.json({ code: 'UNAVAILABLE', message: 'Job records are not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, secret)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  try {
    const cursor = new URL(request.url).searchParams.get('cursor');
    return Response.json(await readJobPage(database, cursor), { headers: privateHeaders });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'INVALID_SPEC')
      return Response.json({ code: 'INVALID_SPEC', message: 'Invalid job cursor.' }, { status: 400, headers: privateHeaders });
    return Response.json({ code: 'UNAVAILABLE', message: 'Hosted job records are unavailable.' }, { status: 503, headers: privateHeaders });
  }
}
