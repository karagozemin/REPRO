import { timingSafeEqual } from 'node:crypto';
import { Sandbox } from 'e2b';
export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) {
  const expected = process.env.OPERATOR_AUTH_SECRET;
  const supplied = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  if (!expected || !process.env.E2B_API_KEY) return Response.json({ code: 'UNAVAILABLE', message: 'Operator E2B execution is not configured.' }, { status: 503 });
  const a = Buffer.from(supplied), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return Response.json({ code: 'POLICY_DENIED', message: 'Operator authorization failed.' }, { status: 403 });
  let sandbox: Sandbox | undefined;
  try {
    sandbox = await Sandbox.create({ allowInternetAccess: false, network: { allowPublicTraffic: false }, timeoutMs: 60_000, metadata: { product: 'repro', purpose: 'owned-fixture-smoke' }, ...(process.env.E2B_TEMPLATE_ID ? { template: process.env.E2B_TEMPLATE_ID } : {}) });
    const assertion = await sandbox.commands.run('assert 2 + 2 == 4; print("PASS")', { shell: ['python3', '-c'], timeoutMs: 10_000 });
    const network = await sandbox.commands.run('import socket\ns=socket.socket()\ns.settimeout(3)\ntry:\n s.connect(("1.1.1.1",80))\n s.sendall(b"GET / HTTP/1.1\\r\\nHost: 1.1.1.1\\r\\nConnection: close\\r\\n\\r\\n")\n data=s.recv(32)\n print("NETWORK_OPEN" if data.startswith(b"HTTP/") else "NETWORK_DENIED")\nexcept Exception:\n print("NETWORK_DENIED")\nfinally:\n s.close()', { shell: ['python3', '-c'], timeoutMs: 15_000 });
    const result = { sandboxId: sandbox.sandboxId, fixturePass: assertion.exitCode === 0 && assertion.stdout.trim() === 'PASS', outboundNetworkDenied: network.exitCode === 0 && network.stdout.trim() === 'NETWORK_DENIED', mode: 'OWNED_FIXTURE' };
    return Response.json(result, { status: result.fixturePass && result.outboundNetworkDenied ? 200 : 503 });
  } catch { return Response.json({ code: 'SANDBOX_UNAVAILABLE', message: 'E2B execution failed; no result substituted.' }, { status: 503 }); }
  finally { if (sandbox) await sandbox.kill(); }
}
