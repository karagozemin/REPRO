import { FIXTURE_DIGEST, PROFILE, signerFromPkcs8 } from '../../../../../../packages/core/src/index';
export async function GET() {
  const signer = process.env.RECEIPT_SIGNING_PRIVATE_KEY ? signerFromPkcs8(process.env.RECEIPT_SIGNING_PRIVATE_KEY) : null;
  return Response.json({ fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selectors: ['passes', 'fails'], payable: false, receiptSigner: signer ? { keyId: signer.keyId, publicKey: signer.publicKey, persistence: 'CONFIGURED' } : { persistence: 'EPHEMERAL' } });
}
