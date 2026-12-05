import { discoverHederaFacilitatorTerms } from '../../../../../../packages/core/src/x402';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const url = process.env.X402_FACILITATOR_URL;
  const headers = { 'Cache-Control': 'no-store' };
  if (!url) return Response.json({ code: 'PROVIDER_UNAVAILABLE', message: 'x402 facilitator is not configured.' }, { status: 503, headers });
  try {
    const terms = await discoverHederaFacilitatorTerms(url);
    return Response.json({ ...terms, observedAt: new Date().toISOString(), paymentStatus: 'NOT_ENABLED' }, { headers });
  } catch {
    return Response.json({ code: 'PROVIDER_UNAVAILABLE', message: 'Live x402 support could not be verified.' }, { status: 503, headers });
  }
}
