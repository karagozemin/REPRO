import { config } from 'dotenv';
import { resolve } from 'node:path';
import { Sandbox, Template } from 'e2b';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

const name = 'repro-node-builtin-test-v1';

async function main() {
  if (!process.argv.includes('--create')) throw new Error('Use --create to provision the reviewed REPRO E2B template.');
  if (!process.env.E2B_API_KEY) throw new Error('E2B_API_KEY is not configured.');
  if (await Template.exists(name)) throw new Error('Template name already exists; inspect it instead of replacing its build.');

  // No repository files or local credentials enter the template build context.
  const template = Template().fromBaseImage().runCmd('node --version && python3 --version');
  const built = await Template.build(template, name, { cpuCount: 1, memoryMB: 1024 });
  const info = await Template.getInfo(name);
  if (info.templateId !== built.templateId || info.defaultBuild?.buildId !== built.buildId || info.defaultBuild.status !== 'ready') {
    throw new Error('E2B template build did not resolve to the expected ready build.');
  }

  let sandbox: Sandbox | undefined;
  try {
    sandbox = await Sandbox.create(built.templateId, {
      allowInternetAccess: false,
      network: { allowPublicTraffic: false },
      timeoutMs: 60_000,
      metadata: { product: 'repro', purpose: 'template-runtime-check' },
    });
    const node = await sandbox.commands.run('node --version', { timeoutMs: 5000 });
    const python = await sandbox.commands.run('python3 --version', { timeoutMs: 5000 });
    if (node.exitCode !== 0 || python.exitCode !== 0) throw new Error('Pinned template lacks its expected runtimes.');
    const after = await Template.getInfo(name);
    if (after.defaultBuild?.buildId !== built.buildId) throw new Error('Template default build changed during runtime verification.');
    process.stdout.write(`${JSON.stringify({ templateName: name, templateId: built.templateId, buildId: built.buildId,
      sandboxId: sandbox.sandboxId, nodeVersion: node.stdout.trim(), pythonVersion: python.stdout.trim(),
      outboundInternetConfigured: false, publicInboundConfigured: false, status: 'RUNTIME_CHECK_PASSED' })}\n`);
  } finally { if (sandbox) await sandbox.kill(); }
}

void main().catch(() => { process.stderr.write('E2B template provision or runtime check failed; no credentials were logged.\n'); process.exitCode = 1; });
