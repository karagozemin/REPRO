import { admitPublicRepository } from '../../../../../../packages/core/src/repository';
import { stageRepositoryAdmission } from '../../../../../../packages/core/src/repository-admissions';
import { DomainError } from '../../../../../../packages/core/src/index';
import { operatorAuthorized, privateHeaders } from '../../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: Request) {
  const secret = process.env.OPERATOR_AUTH_SECRET;
  const database = process.env.DATABASE_URL;
  const templateId = process.env.E2B_TEMPLATE_ID;
  const buildId = process.env.E2B_TEMPLATE_BUILD_ID;
  if (!secret || !database || !templateId || !buildId)
    return Response.json({ code: 'UNAVAILABLE', message: 'Durable staging is not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, secret))
    return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  if (Number(request.headers.get('content-length') ?? 0) > 2048)
    return Response.json({ code: 'INVALID_SPEC', message: 'Request is too large.' }, { status: 413, headers: privateHeaders });
  try {
    if (!request.body) return Response.json({ code: 'INVALID_SPEC', message: 'Request body is required.' }, { status: 400, headers: privateHeaders });
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 2048) return Response.json({ code: 'INVALID_SPEC', message: 'Request is too large.' }, { status: 413, headers: privateHeaders });
        chunks.push(value);
      }
    } finally { await reader.cancel().catch(() => {}); }
    const admitted = await admitPublicRepository(JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown);
    const staged = await stageRepositoryAdmission(database, admitted, { templateId, buildId });
    return Response.json(staged, { status: staged.status === 'CREATED' ? 201 : 200, headers: privateHeaders });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ code: 'INVALID_SPEC', message: 'Malformed JSON request.' }, { status: 400, headers: privateHeaders });
    if (error instanceof DomainError) return Response.json({ code: error.code, message: error.message },
      { status: error.code === 'RATE_LIMITED' ? 429 : error.code === 'PROVIDER_UNAVAILABLE' ? 503 : 422, headers: privateHeaders });
    return Response.json({ code: 'UNAVAILABLE', message: 'Repository staging failed; no job or payment was created.' },
      { status: 503, headers: privateHeaders });
  }
}
