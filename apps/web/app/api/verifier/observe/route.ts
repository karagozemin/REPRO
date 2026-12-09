import { CommandExitError, Sandbox, Template } from 'e2b';
import { z } from 'zod';
import { canonical, digest, FIXTURE_DIGEST, normalizeSpec, PROFILE, signerFromPkcs8 } from '../../../../../../packages/core/src/index';
import { issueVerifierDiagnostic } from '../../../../../../packages/core/src/verifier-diagnostic';
import { operatorAuthorized, privateHeaders } from '../../operator-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const requestSchema = z.object({ fixtureDigest: z.literal(FIXTURE_DIGEST),
  profile: z.literal(PROFILE), selector: z.enum(['passes','fails']),
  expectedSpecHash: z.string().regex(/^sha256:[0-9a-f]{64}$/) }).strict();

export async function POST(request: Request) {
  if (process.env.SERVICE_ROLE !== 'verifier' || !process.env.OPERATOR_AUTH_SECRET ||
    !process.env.VERIFIER_SIGNING_PRIVATE_KEY || !process.env.HEDERA_VERIFIER_ACCOUNT_ID ||
    !process.env.E2B_API_KEY || !process.env.E2B_TEMPLATE_ID || !process.env.E2B_TEMPLATE_BUILD_ID)
    return Response.json({ code: 'UNAVAILABLE', message: 'Private verifier observation is not configured.' }, { status: 503, headers: privateHeaders });
  if (!operatorAuthorized(request, process.env.OPERATOR_AUTH_SECRET))
    return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403, headers: privateHeaders });
  let sandbox: Sandbox | undefined;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return Response.json({ code: 'INVALID_SPEC' }, { status: 400, headers: privateHeaders });
    const parsed = requestSchema.safeParse(JSON.parse(raw) as unknown);
    if (!parsed.success) return Response.json({ code: 'INVALID_SPEC' }, { status: 400, headers: privateHeaders });
    const spec = normalizeSpec({ fixtureId: 'repro/arithmetic', fixtureDigest: parsed.data.fixtureDigest,
      profile: parsed.data.profile, selector: parsed.data.selector, maxBudgetUnits: '0' }).spec;
    if (spec.specHash !== parsed.data.expectedSpecHash)
      return Response.json({ code: 'INVALID_SPEC', message: 'Pinned fixture specification differs.' }, { status: 400, headers: privateHeaders });
    const templateId = process.env.E2B_TEMPLATE_ID;
    const buildId = process.env.E2B_TEMPLATE_BUILD_ID;
    const template = await Template.getInfo(templateId);
    if (template.templateId !== templateId || template.defaultBuild?.buildId !== buildId || template.defaultBuild.status !== 'ready')
      throw new Error('Pinned verifier runtime unavailable.');
    sandbox = await Sandbox.create(templateId, { allowInternetAccess: false,
      network: { allowPublicTraffic: false }, timeoutMs: 50_000,
      metadata: { product: 'repro', purpose: 'affiliated-verifier-owned-fixture' } });
    const observedBuild = await Template.getInfo(templateId);
    if (observedBuild.defaultBuild?.buildId !== buildId) throw new Error('Verifier runtime changed.');
    let output;
    try { output = await sandbox.commands.run('print(2 + 2)', { shell: ['python3', '-c'], timeoutMs: 10_000 }); }
    catch (error) { if (!(error instanceof CommandExitError)) throw error; throw new Error('Owned fixture execution failed.'); }
    if (output.exitCode !== 0 || output.stdout.trim() !== '4' || output.stderr.trim()) throw new Error('Unexpected owned fixture output.');
    const runtime = await sandbox.commands.run('python3 --version', { timeoutMs: 5000 });
    if (runtime.exitCode !== 0) throw new Error('Python runtime unavailable.');
    const network = await sandbox.commands.run('import socket\ns=socket.socket();s.settimeout(3)\ntry:\n s.connect(("1.1.1.1",80));s.sendall(b"GET / HTTP/1.1\\r\\nHost: 1.1.1.1\\r\\nConnection: close\\r\\n\\r\\n");print("NETWORK_OPEN" if s.recv(32).startswith(b"HTTP/") else "NETWORK_DENIED")\nexcept Exception: print("NETWORK_DENIED")\nfinally: s.close()', { shell: ['python3', '-c'], timeoutMs: 5000 });
    if (network.exitCode !== 0 || network.stdout.trim() !== 'NETWORK_DENIED') throw new Error('Verifier network denial was not confirmed.');
    const expected = parsed.data.selector === 'passes' ? 4 : 5;
    const outputHash = digest(canonical({ observed: 4, expected, matched: 4 === expected, stdout: output.stdout.trim() }));
    const environmentHash = digest(canonical({ templateId, buildId, python: runtime.stdout.trim(), outboundHttpDenied: true }));
    const signer = signerFromPkcs8(process.env.VERIFIER_SIGNING_PRIVATE_KEY);
    const diagnostic = issueVerifierDiagnostic({ specHash: spec.specHash,
      fixtureDigest: FIXTURE_DIGEST, selector: parsed.data.selector,
      verdict: expected === 4 ? 'PASS' : 'FAIL', actual: 4, expected,
      outputHash, environmentHash, sandboxId: sandbox.sandboxId, templateId,
      templateBuildId: buildId, observedAt: new Date().toISOString() }, signer);
    return Response.json({ diagnostic, environment: { pythonVersion: runtime.stdout.trim(),
      outboundHttpDenied: true } },
    { status: 201, headers: privateHeaders });
  } catch {
    return Response.json({ code: 'UNAVAILABLE', message: 'Verifier observation was not completed.' }, { status: 503, headers: privateHeaders });
  } finally { if (sandbox) await sandbox.kill().catch(() => {}); }
}
