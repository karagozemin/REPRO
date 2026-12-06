import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Sandbox } from 'e2b';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (!process.env.E2B_API_KEY) throw new Error('E2B_API_KEY is missing.');
  let stage = 'create';
  let sandbox: Sandbox | undefined;
  try {
  sandbox = await Sandbox.create({
    ...(process.env.E2B_TEMPLATE_ID ? { template: process.env.E2B_TEMPLATE_ID } : {}),
    allowInternetAccess: false,
    network: { allowPublicTraffic: false },
    timeoutMs: 60_000,
    metadata: { product: 'repro', purpose: 'owned-fixture-smoke' },
  });
    stage = 'assertion';
    const assertion = await sandbox.commands.run('assert 2 + 2 == 4; print("PASS")', { shell: ['python3', '-c'], timeoutMs: 10_000 });
    stage = 'network-check';
    const network = await sandbox.commands.run('import socket\ns=socket.socket()\ns.settimeout(3)\ntry:\n s.connect(("1.1.1.1",80))\n s.sendall(b"GET / HTTP/1.1\\r\\nHost: 1.1.1.1\\r\\nConnection: close\\r\\n\\r\\n")\n data=s.recv(32)\n print("NETWORK_OPEN" if data.startswith(b"HTTP/") else "NETWORK_DENIED")\nexcept Exception:\n print("NETWORK_DENIED")\nfinally:\n s.close()', { shell: ['python3', '-c'], timeoutMs: 15_000 });
    const pass = assertion.exitCode === 0 && assertion.stdout.trim() === 'PASS';
    const denied = network.exitCode === 0 && network.stdout.trim() === 'NETWORK_DENIED';
    process.stdout.write(`${JSON.stringify({ sandboxId: sandbox.sandboxId, fixturePass: pass, outboundNetworkDenied: denied })}\n`);
    if (!pass || !denied) process.exitCode = 1;
  } catch (error) {
    const safe = error && typeof error === 'object' ? error as { name?: string; status?: number; statusCode?: number } : {};
    process.stderr.write(`E2B smoke failed at ${stage}; error type ${safe.name ?? 'unknown'}, status ${safe.status ?? safe.statusCode ?? 'unavailable'}.\n`);
    process.exitCode = 1;
  } finally { if (sandbox) await sandbox.kill(); }
}
void main().catch(() => { process.stderr.write('E2B cleanup failed; no credential details logged.\n'); process.exitCode = 1; });
