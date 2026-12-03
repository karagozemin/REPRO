import { FIXTURE_DIGEST, PROFILE } from '../../../../../../packages/core/src/index';
export async function GET() { return Response.json({ fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selectors: ['passes', 'fails'], payable: false }); }
