import { admitPublicRepository } from '../../../../../../packages/core/src/repository';
import { DomainError } from '../../../../../../packages/core/src/index';

export async function POST(request: Request) {
  try {
    if (Number(request.headers.get('content-length') ?? 0) > 2048) return Response.json({ code: 'INVALID_SPEC', message: 'Request is too large.' }, { status: 413 });
    if (!request.body) return Response.json({ code: 'INVALID_SPEC', message: 'Request body is required.' }, { status: 400 });
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = []; let length = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 2048) return Response.json({ code: 'INVALID_SPEC', message: 'Request is too large.' }, { status: 413 });
        chunks.push(value);
      }
    } finally { await reader.cancel().catch(() => {}); }
    let input: unknown;
    try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return Response.json({ code: 'INVALID_SPEC', message: 'Malformed JSON request.' }, { status: 400 }); }
    return Response.json(await admitPublicRepository(input));
  } catch (error) {
    if (error instanceof DomainError) return Response.json({ code: error.code, message: error.message }, { status: error.code === 'RATE_LIMITED' ? 429 : error.code === 'PROVIDER_UNAVAILABLE' ? 503 : 422 });
    return Response.json({ code: 'PROVIDER_UNAVAILABLE', message: 'Repository admission is unavailable.' }, { status: 503 });
  }
}
