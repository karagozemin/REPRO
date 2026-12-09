import { config } from 'dotenv';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { FIXTURE_DIGEST, normalizeSpec, PROFILE, signerFromPkcs8 } from '../packages/core/src/index.js';
import { verifyVerifierDiagnostic } from '../packages/core/src/verifier-diagnostic.js';
import { GET as capabilities } from '../apps/web/app/api/verifier/capabilities/route.js';
import { POST as observe } from '../apps/web/app/api/verifier/observe/route.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
process.env.SERVICE_ROLE = 'verifier';

async function main() {
  if (!process.env.OPERATOR_AUTH_SECRET || !process.env.VERIFIER_SIGNING_PRIVATE_KEY)
    throw new Error('Local verifier credentials are not configured.');
  const cap = await capabilities();
  if (cap.status !== 200) throw new Error('Verifier capabilities unavailable.');
  const publicCapabilities = await cap.json() as { publicKey: string; accountId: string; affiliation: string; paymentStatus: string };
  if (publicCapabilities.affiliation !== 'SAME_OPERATOR' || publicCapabilities.paymentStatus !== 'NOT_ENABLED')
    throw new Error('Verifier capability labels are not truthful.');
  const spec = normalizeSpec({ fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST,
    profile: PROFILE, selector: 'passes', maxBudgetUnits: '0' }).spec;
  const body = JSON.stringify({ fixtureDigest: FIXTURE_DIGEST, profile: PROFILE,
    selector: 'passes', expectedSpecHash: spec.specHash });
  const endpoint = 'http://localhost/api/verifier/observe';
  const denied = await observe(new Request(endpoint, { method: 'POST', body }));
  if (denied.status !== 403) throw new Error('Anonymous verifier execution was not denied.');
  const response = await observe(new Request(endpoint, { method: 'POST', body,
    headers: { authorization: `Bearer ${process.env.OPERATOR_AUTH_SECRET}` } }));
  if (response.status !== 201) throw new Error('Remote verifier observation was not completed.');
  const data = await response.json() as { diagnostic: unknown; environment: { outboundHttpDenied: boolean } };
  const key = signerFromPkcs8(process.env.VERIFIER_SIGNING_PRIVATE_KEY).publicKey;
  if (key !== publicCapabilities.publicKey || !data.environment.outboundHttpDenied)
    throw new Error('Verifier key or sandbox network observation differs.');
  const checked = verifyVerifierDiagnostic(data.diagnostic, key);
  if (checked.payload.specHash !== spec.specHash || checked.payload.verdict !== 'PASS')
    throw new Error('Signed diagnostic does not bind the observed spec and verdict.');
  const evidence = { service: 'REPRO_VERIFIER', mode: checked.payload.mode, affiliation: checked.payload.affiliation,
    paymentStatus: checked.payload.paymentStatus, accountId: publicCapabilities.accountId,
    signatureVerified: true, environment: data.environment, diagnostic: checked };
  const path = resolve(process.cwd(), 'evidence/verifier-owned-fixture-2026-12-09.json');
  await writeFile(path, `${JSON.stringify(evidence, null, 2)}\n`, { flag: 'wx', mode: 0o644 });
  process.stdout.write(`${JSON.stringify({ path, accountId: publicCapabilities.accountId,
    sandboxId: checked.payload.sandboxId, verdict: checked.payload.verdict,
    signatureVerified: true, outboundHttpDenied: true, paymentStatus: checked.payload.paymentStatus })}\n`);
}
void main().catch(() => { process.stderr.write('Verifier live probe failed; no credentials were logged.\n'); process.exitCode = 1; });
