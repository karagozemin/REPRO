import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import { admitPublicRepository } from '../packages/core/src/repository.js';
import { issueReceipt, signerFromPkcs8, verifyReceipt, type RemoteReceiptPayload } from '../packages/core/src/index.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

const hash = /^sha256:[0-9a-f]{64}$/;
const resultSchema = z.object({
  mode: z.literal('REMOTE_PUBLIC_REPO_TEST'), payment: z.literal('NONE'), affiliation: z.literal('REPRO_EXECUTION'),
  repository: z.string(), commit: z.string().regex(/^[0-9a-f]{40}$/), treeSha: z.string().regex(/^[0-9a-f]{40}$/), specHash: z.string().regex(hash), selector: z.string(),
  sandboxId: z.string().regex(/^[A-Za-z0-9_-]{10,80}$/), networkPolicy: z.literal('INTERNET_DISABLED'), outboundHttpDenied: z.literal(true),
  nodeVersion: z.string().regex(/^v\d+\.\d+\.\d+$/), archiveDigest: z.string().regex(hash), outputHash: z.string().regex(hash),
  durationMs: z.number().int().min(0).max(30_000), exitCode: z.number().int().min(0).max(255), verdict: z.enum(['PASS', 'FAIL']),
}).passthrough();

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error('Usage: pnpm sign:remote evidence/e2b-pinned-pass-*.json');
  const secret = process.env.RECEIPT_SIGNING_PRIVATE_KEY;
  if (!secret) throw new Error('Receipt signer unavailable.');
  const result = resultSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  if ((result.exitCode === 0) !== (result.verdict === 'PASS')) throw new Error('Verdict and exit code disagree.');
  const admitted = await admitPublicRepository({ repository: result.repository, commit: result.commit, profile: 'node-builtin-test-v1', selector: result.selector });
  if (admitted.treeSha !== result.treeSha || admitted.specHash !== result.specHash) throw new Error('Pinned source and execution result disagree.');
  const signer = signerFromPkcs8(secret);
  const payload: RemoteReceiptPayload = { schemaVersion: '1.0', receiptId: randomUUID(), jobId: null, mode: 'REMOTE_PUBLIC_REPO_TEST', spec: { repository: admitted.repository, commit: admitted.commit, treeSha: admitted.treeSha, profile: 'node-builtin-test-v1', selector: admitted.selector, specHash: admitted.specHash }, verdict: result.verdict, execution: { sandboxId: result.sandboxId, nodeVersion: result.nodeVersion, archiveDigest: result.archiveDigest, outputHash: result.outputHash, outboundHttpDenied: true, durationMs: result.durationMs, exitCode: result.exitCode }, payments: { customerTx: null, inputTxs: [] }, issuedAt: new Date().toISOString(), signerKeyId: signer.keyId };
  const receipt = issueReceipt(payload, signer);
  if (verifyReceipt(receipt, signer.publicKey).integrity !== 'VALID') throw new Error('Local receipt verification failed.');
  const output = resolve(process.cwd(), '.local', `remote-receipt-${payload.receiptId}.json`);
  await writeFile(output, `${JSON.stringify(receipt, null, 2)}\n`, { mode: 0o600 });
  process.stdout.write(`${JSON.stringify({ output, receiptId: payload.receiptId, payloadHash: receipt.payloadHash, verdict: payload.verdict, signerKeyId: signer.keyId })}\n`);
}
void main().catch(() => { process.stderr.write('Remote receipt signing failed; no key was logged.\n'); process.exitCode = 1; });
