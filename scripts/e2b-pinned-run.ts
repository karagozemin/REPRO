import { config } from 'dotenv';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { CommandExitError, Sandbox, Template } from 'e2b';
import { admitPublicRepository } from '../packages/core/src/repository.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

class OutputLimitError extends Error {}

async function fetchArchive(owner: string, repo: string, commit: string) {
  const api = new URL(`https://api.github.com/repos/${owner}/${repo}/tarball/${commit}`);
  const redirect = await fetch(api, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'REPRO-isolated-runner' } });
  if (redirect.status !== 302) throw new Error('GitHub archive redirect unavailable.');
  const location = new URL(redirect.headers.get('location') ?? '');
  if (location.protocol !== 'https:' || location.hostname !== 'codeload.github.com' || !location.pathname.endsWith(`/${commit}`)) throw new Error('GitHub archive target is not allowed.');
  const response = await fetch(location, { redirect: 'error', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'REPRO-isolated-runner' } });
  if (!response.ok || !response.body) throw new Error('GitHub archive unavailable.');
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      total += value.byteLength;
      if (total > 25_000_000) throw new Error('Compressed archive exceeds limit.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  return Buffer.concat(chunks);
}

async function main() {
  let stage = 'admission';
  let outputLimitExceeded = false;
  try {
  if (!process.argv.includes('--execute') || !process.argv[2]) throw new Error('Usage: pnpm run:pinned-e2b path/to/spec.json --execute');
  if (!process.env.E2B_API_KEY) throw new Error('E2B_API_KEY is not configured.');
  const templateId = process.env.E2B_TEMPLATE_ID;
  const expectedBuildId = process.env.E2B_TEMPLATE_BUILD_ID;
  if (!templateId || !expectedBuildId) throw new Error('A reviewed E2B template ID and build ID are required.');
  const template = await Template.getInfo(templateId);
  if (template.templateId !== templateId || template.defaultBuild?.buildId !== expectedBuildId || template.defaultBuild.status !== 'ready')
    throw new Error('The configured E2B runtime build is unavailable or has changed.');
  const input = JSON.parse(await readFile(process.argv[2], 'utf8')) as { repository: string; commit: string; profile: string; selector: string };
  const admitted = await admitPublicRepository(input);
  stage = 'archive';
  const path = new URL(admitted.repository).pathname.split('/');
  const archive = await fetchArchive(path[1]!, path[2]!, admitted.commit);
  const archiveDigest = `sha256:${createHash('sha256').update(archive).digest('hex')}`;
  const extractor = await readFile(resolve(process.cwd(), 'scripts/sandbox-extract.py'), 'utf8');
  let sandbox: Sandbox | undefined;
  try {
    stage = 'sandbox-create';
    sandbox = await Sandbox.create(templateId, { allowInternetAccess: false, network: { allowPublicTraffic: false }, timeoutMs: 90_000, metadata: { product: 'repro', purpose: 'pinned-public-test' } });
    const currentTemplate = await Template.getInfo(templateId);
    if (currentTemplate.defaultBuild?.buildId !== expectedBuildId) throw new Error('E2B runtime build changed before execution.');
    stage = 'upload';
    await sandbox.files.write('/tmp/repro-source.tar.gz', archive);
    await sandbox.files.write('/tmp/repro-extract.py', extractor);
    stage = 'extract';
    const extracted = await sandbox.commands.run('python3 /tmp/repro-extract.py', { timeoutMs: 20_000 });
    if (extracted.exitCode !== 0) throw new Error('Isolated extraction rejected the archive.');
    const runtime = await sandbox.commands.run('node --version', { timeoutMs: 5000 });
    if (runtime.exitCode !== 0) throw new Error('Node runtime unavailable in sandbox.');
    stage = 'network-check';
    const network = await sandbox.commands.run('import socket\ns=socket.socket();s.settimeout(3)\ntry:\n s.connect(("1.1.1.1",80));s.sendall(b"GET / HTTP/1.1\\r\\nHost: 1.1.1.1\\r\\nConnection: close\\r\\n\\r\\n");print("NETWORK_OPEN" if s.recv(32).startswith(b"HTTP/") else "NETWORK_DENIED")\nexcept Exception: print("NETWORK_DENIED")\nfinally: s.close()', { shell: ['python3', '-c'], timeoutMs: 5000 });
    if (network.exitCode !== 0 || network.stdout.trim() !== 'NETWORK_DENIED') throw new Error('Sandbox network policy could not be confirmed.');
    const started = performance.now();
    const outputHash = createHash('sha256'); let output = ''; let truncated = false; let outputBytes = 0;
    const capture = (kind: string) => (chunk: string) => {
      outputBytes += Buffer.byteLength(chunk);
      if (outputBytes > 65_536) { outputLimitExceeded = true; throw new OutputLimitError('Sandbox output exceeded the operator limit.'); }
      outputHash.update(kind).update(chunk);
      if (output.length < 16_384) output += chunk.slice(0, 16_384 - output.length);
      if (output.length >= 16_384) truncated = true;
    };
    let exitCode: number;
    stage = 'test-command';
    try {
      const result = await sandbox.commands.run(admitted.selector, { shell: ['node', '--test'], cwd: '/tmp/repro-source', timeoutMs: 30_000, retainOutput: false, onStdout: capture('stdout'), onStderr: capture('stderr') });
      exitCode = result.exitCode;
    } catch (error) {
      if (!(error instanceof CommandExitError)) throw error;
      exitCode = error.exitCode;
    }
    process.stdout.write(`${JSON.stringify({ mode: 'REMOTE_PUBLIC_REPO_TEST', payment: 'NONE', affiliation: 'REPRO_EXECUTION', repository: admitted.repository, commit: admitted.commit, treeSha: admitted.treeSha, specHash: admitted.specHash, selector: admitted.selector, sandboxId: sandbox.sandboxId, templateId, templateBuildId: expectedBuildId, networkPolicy: 'INTERNET_DISABLED', publicIngressConfigured: false, outboundHttpDenied: true, nodeVersion: runtime.stdout.trim(), archiveDigest, outputHash: `sha256:${outputHash.digest('hex')}`, outputExcerpt: output, outputTruncated: truncated, durationMs: Math.round(performance.now() - started), exitCode, verdict: exitCode === 0 ? 'PASS' : 'FAIL' })}\n`);
  } finally { if (sandbox) await sandbox.kill(); }
  } catch (error) {
    const kind = error && typeof error === 'object' && 'name' in error ? String(error.name) : 'unknown';
    process.stderr.write(`Pinned E2B run failed at ${stage} (${outputLimitExceeded ? 'OUTPUT_LIMIT' : kind}); no secret was logged.\n`);
    process.exitCode = 1;
  }
}
void main();
