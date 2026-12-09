import { DomainError } from '../../../../../../packages/core/src/index';
import { appendPolicy, readLatestPolicy } from '../../../../../../packages/core/src/policy-store';
import { operatorAuthorized, privateHeaders } from '../../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const secret = process.env.OPERATOR_AUTH_SECRET;
  const database = process.env.DATABASE_URL;
  if (!secret || !database) return Response.json({ code: 'UNAVAILABLE', message: 'Policy storage is not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, secret)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  try {
    const current = await readLatestPolicy(database);
    if (!current) return Response.json({ code: 'POLICY_UNAVAILABLE', message: 'No policy version exists to pause.' }, { status: 409, headers: privateHeaders });
    if (current.rules.paused) return Response.json({ policy: current }, { headers: privateHeaders });
    const policy = await appendPolicy(database, { ...current.rules, paused: true }, current.version);
    return Response.json({ policy }, { status: 201, headers: privateHeaders });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'POLICY_CONFLICT')
      return Response.json({ code: error.code, message: error.message }, { status: 409, headers: privateHeaders });
    return Response.json({ code: 'UNAVAILABLE', message: 'Pause could not be recorded.' }, { status: 503, headers: privateHeaders });
  }
}
