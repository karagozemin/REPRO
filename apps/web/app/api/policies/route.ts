import { z } from 'zod';
import { DomainError } from '../../../../../packages/core/src/index';
import { appendPolicy, readLatestPolicy } from '../../../../../packages/core/src/policy-store';
import { operatorAuthorized, privateHeaders } from '../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function access(request: Request) {
  const secret = process.env.OPERATOR_AUTH_SECRET;
  const database = process.env.DATABASE_URL;
  if (!secret || !database) return { error: Response.json({ code: 'UNAVAILABLE', message: 'Policy storage is not configured.' }, { status: 503, headers: privateHeaders }) };
  if (!operatorAuthorized(request, secret)) return { error: Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders }) };
  return { database };
}

export async function GET(request: Request) {
  const auth = access(request);
  if (auth.error) return auth.error;
  try { return Response.json({ policy: await readLatestPolicy(auth.database!) }, { headers: privateHeaders }); }
  catch { return Response.json({ code: 'UNAVAILABLE', message: 'Hosted policy records are unavailable.' }, { status: 503, headers: privateHeaders }); }
}

const changeSchema = z.object({ expectedVersion: z.string().regex(/^[1-9][0-9]*$/).nullable(), rules: z.unknown() }).strict();

export async function PUT(request: Request) {
  const auth = access(request);
  if (auth.error) return auth.error;
  try {
    const raw = await request.text();
    if (raw.length > 8192) throw new DomainError('INVALID_SPEC', 'Policy request is too large.');
    const parsed = changeSchema.safeParse(JSON.parse(raw) as unknown);
    if (!parsed.success) throw new DomainError('INVALID_SPEC', 'Invalid policy request.');
    const policy = await appendPolicy(auth.database!, parsed.data.rules, parsed.data.expectedVersion);
    return Response.json({ policy }, { status: 201, headers: privateHeaders });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'POLICY_CONFLICT')
      return Response.json({ code: error.code, message: error.message }, { status: 409, headers: privateHeaders });
    if (error instanceof SyntaxError || error instanceof DomainError && error.code === 'INVALID_SPEC')
      return Response.json({ code: 'INVALID_SPEC', message: 'Invalid policy request.' }, { status: 400, headers: privateHeaders });
    return Response.json({ code: 'UNAVAILABLE', message: 'Policy update could not be recorded.' }, { status: 503, headers: privateHeaders });
  }
}
