import { DomainError } from '../../../../../../packages/core/src/index';
import { readJobDetail } from '../../../../../../packages/core/src/jobs-read';
import { operatorAuthorized, privateHeaders } from '../../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const secret = process.env.OPERATOR_AUTH_SECRET;
  const database = process.env.DATABASE_URL;
  if (!secret || !database) return Response.json({ code: 'UNAVAILABLE', message: 'Job records are not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, secret)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  const { id } = await context.params;
  try {
    const detail = await readJobDetail(database, id);
    if (!detail) return Response.json({ code: 'NOT_FOUND', message: 'No job has this ID.' }, { status: 404, headers: privateHeaders });
    return Response.json(detail, { headers: privateHeaders });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'INVALID_SPEC')
      return Response.json({ code: 'INVALID_SPEC', message: 'Invalid job ID.' }, { status: 400, headers: privateHeaders });
    return Response.json({ code: 'UNAVAILABLE', message: 'Hosted job detail is unavailable.' }, { status: 503, headers: privateHeaders });
  }
}
