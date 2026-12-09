import { signerFromPkcs8, FIXTURE_DIGEST, PROFILE } from '../../../../../../packages/core/src/index';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  if (process.env.SERVICE_ROLE !== 'verifier' || !process.env.VERIFIER_SIGNING_PRIVATE_KEY ||
    !process.env.HEDERA_VERIFIER_ACCOUNT_ID || !process.env.E2B_API_KEY ||
    !process.env.E2B_TEMPLATE_ID || !process.env.E2B_TEMPLATE_BUILD_ID)
    return Response.json({ code: 'UNAVAILABLE', message: 'Verifier service is not configured.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  try {
    const signer = signerFromPkcs8(process.env.VERIFIER_SIGNING_PRIVATE_KEY);
    return Response.json({ service: 'REPRO_VERIFIER', network: 'hedera:testnet',
      affiliation: 'SAME_OPERATOR', mode: 'OPERATOR_OWNED_FIXTURE_OBSERVATION',
      paymentStatus: 'NOT_ENABLED', publicRepositoryExecution: false,
      name: 'verifier.repro.eth', accountId: process.env.HEDERA_VERIFIER_ACCOUNT_ID,
      publicKey: signer.publicKey, signerKeyId: signer.keyId,
      fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selectors: ['passes', 'fails'] },
    { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ code: 'UNAVAILABLE', message: 'Verifier identity is invalid.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
