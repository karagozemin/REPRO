import { config } from 'dotenv';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { FIXTURE_DIGEST, normalizeSpec, PROFILE, signerFromPkcs8 } from '../packages/core/src/index.js';
import { verifyVerifierDiagnostic } from '../packages/core/src/verifier-diagnostic.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const endpoint = 'https://repro-verifier.vercel.app';

async function main() {
  if (!process.env.VERIFIER_OPERATOR_AUTH_SECRET || !process.env.VERIFIER_SIGNING_PRIVATE_KEY)
    throw new Error('Verifier credentials unavailable.');
  const capabilityResponse = await fetch(`${endpoint}/api/verifier/capabilities`, { cache: 'no-store' });
  if (capabilityResponse.status !== 200) throw new Error('Public verifier capabilities unavailable.');
  const cap = await capabilityResponse.json() as { accountId: string; publicKey: string; signerKeyId: string;
    affiliation: string; paymentStatus: string };
  const signer = signerFromPkcs8(process.env.VERIFIER_SIGNING_PRIVATE_KEY);
  if (cap.publicKey !== signer.publicKey || cap.affiliation !== 'SAME_OPERATOR' || cap.paymentStatus !== 'NOT_ENABLED')
    throw new Error('Public verifier identity differs from local pinned service identity.');
  const spec = normalizeSpec({ fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST,
    profile: PROFILE, selector: 'passes', maxBudgetUnits: '0' }).spec;
  const body = JSON.stringify({ fixtureDigest: FIXTURE_DIGEST, profile: PROFILE,
    selector: 'passes', expectedSpecHash: spec.specHash });
  const denied = await fetch(`${endpoint}/api/verifier/observe`, { method: 'POST',
    headers: { 'content-type': 'application/json' }, body });
  if (denied.status !== 403) throw new Error('Anonymous remote execution was not denied.');
  const observed = await fetch(`${endpoint}/api/verifier/observe`, { method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.VERIFIER_OPERATOR_AUTH_SECRET}` },
    body, signal: AbortSignal.timeout(65_000) });
  if (observed.status !== 201) throw new Error('Production verifier observation failed.');
  const data = await observed.json() as { diagnostic: unknown;
    environment: { pythonVersion: string; outboundHttpDenied: boolean } };
  const checked = verifyVerifierDiagnostic(data.diagnostic, cap.publicKey);
  if (checked.payload.specHash !== spec.specHash || checked.payload.verdict !== 'PASS' ||
    !data.environment.outboundHttpDenied) throw new Error('Production diagnostic failed validation.');
  const evidence = { endpoint, accountId: cap.accountId, signerKeyId: cap.signerKeyId,
    anonymousObserveStatus: denied.status, authorizedObserveStatus: observed.status,
    signatureVerified: true, paymentStatus: checked.payload.paymentStatus,
    affiliation: checked.payload.affiliation, environment: data.environment, diagnostic: checked };
  const path = resolve(process.cwd(), 'evidence/verifier-production-2026-12-09.json');
  await writeFile(path, `${JSON.stringify(evidence, null, 2)}\n`, { flag: 'wx', mode: 0o644 });
  process.stdout.write(`${JSON.stringify({ path, endpoint, accountId: cap.accountId,
    sandboxId: checked.payload.sandboxId, verdict: checked.payload.verdict,
    signatureVerified: true, anonymousObserveStatus: denied.status,
    paymentStatus: checked.payload.paymentStatus })}\n`);
}
void main().catch(() => { process.stderr.write('Production verifier probe failed; no credentials were logged.\n'); process.exitCode = 1; });
