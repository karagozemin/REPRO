/** One-shot, same-operator x402 Hedera testnet rail probe. Not a customer payment. */
import { config } from 'dotenv';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { ExactHederaScheme } from '@x402/hedera/exact/client';
import { createClientHederaSigner, PrivateKey } from '@x402/hedera';
import { HTTPFacilitatorClient } from '@x402/core/server';
import { buildHederaExactRequirements } from '../packages/core/src/x402-server.ts';
import { inspectHbarTransfer } from '../packages/core/src/hedera-payment.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const amountAtomic = '100000'; // 0.001 testnet HBAR
const statePath = resolve(process.cwd(), '.local/x402-internal-transfer-attempt.json');
const evidencePath = resolve(process.cwd(), 'evidence/x402-affiliated-transfer-2026-12-09.json');
const accountPattern = /^\d+\.\d+\.\d+$/;

async function main() {
  if (process.argv[2] !== '--execute-once') throw new Error('Pass --execute-once to authorize one internal testnet transfer.');
  const payer = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const payee = process.env.HEDERA_VERIFIER_ACCOUNT_ID;
  const privateKey = process.env.HEDERA_AGENT_PRIVATE_KEY;
  const facilitatorUrl = process.env.X402_FACILITATOR_URL;
  const mirrorUrl = process.env.HEDERA_MIRROR_NODE_URL;
  if (!payer || !accountPattern.test(payer) || !payee || !accountPattern.test(payee) || payer === payee ||
      !privateKey || process.env.HEDERA_AGENT_KEY_TYPE !== 'ECDSA' || !facilitatorUrl || !mirrorUrl)
    throw new Error('The internal testnet x402 probe is not safely configured.');
  await mkdir(resolve(process.cwd(), '.local'), { recursive: true, mode: 0o700 });
  if (await readFile(statePath, 'utf8').then(() => true).catch(() => false) ||
      await readFile(evidencePath, 'utf8').then(() => true).catch(() => false))
    throw new Error('A prior x402 probe attempt exists. Inspect it before any new transfer.');

  const requirements = await buildHederaExactRequirements({ facilitatorUrl,
    payTo: payee, amountAtomic, maxTimeoutSeconds: 300 });
  const signer = createClientHederaSigner(payer, PrivateKey.fromStringECDSA(privateKey),
    { network: 'hedera:testnet' });
  const signed = await new ExactHederaScheme(signer).createPaymentPayload(2, requirements);
  const paymentPayload = { x402Version: 2, accepted: requirements, payload: signed.payload };
  const facilitator = new HTTPFacilitatorClient({ url: facilitatorUrl, timeoutMs: 12_000 });
  const verified = await facilitator.verify(paymentPayload, requirements);
  if (!verified.isValid || verified.payer !== payer) throw new Error('Facilitator did not verify the intended payer.');

  // Marker precedes the irreversible settlement call. A timeout/crash blocks
  // rerun until the operator checks chain state; no blind resubmission.
  const payloadDigest = `sha256:${createHash('sha256').update(JSON.stringify(paymentPayload)).digest('hex')}`;
  await writeFile(statePath, JSON.stringify({ status: 'VERIFIED_BEFORE_SETTLEMENT',
    payer, payee, amountAtomic, payloadDigest, at: new Date().toISOString() }, null, 2),
  { mode: 0o600, flag: 'wx' });
  const settled = await facilitator.settle(paymentPayload, requirements);
  if (!settled.success || settled.network !== 'hedera:testnet' || settled.payer !== payer ||
      !/^\d+\.\d+\.\d+@\d+\.\d+$/.test(settled.transaction))
    throw new Error('Settlement was not confirmed by the facilitator; inspect the one-shot marker.');
  const transactionId = settled.transaction.replace('@', '-').replace(/\.(\d+)$/, '-$1');
  await writeFile(statePath, JSON.stringify({ status: 'FACILITATOR_SETTLED_MIRROR_PENDING',
    payer, payee, amountAtomic, payloadDigest, transactionId, at: new Date().toISOString() }, null, 2), { mode: 0o600 });

  const base = new URL(mirrorUrl);
  if (base.protocol !== 'https:' || base.hostname !== 'testnet.mirrornode.hedera.com' || base.pathname !== '/' ||
      base.username || base.password || base.port || base.search || base.hash) throw new Error('Unsupported mirror URL.');
  const transactionUrl = new URL(`/api/v1/transactions/${transactionId}`, base);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await fetch(transactionUrl, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (response.ok) {
      const data = await response.json() as { transactions?: Array<{ transaction_id?: string; transfers?: Array<{ account?: string; amount?: number }> }> };
      const row = data.transactions?.find(item => item.transaction_id === transactionId);
      const transferIndex = row?.transfers?.findIndex(item => item.account === payee && item.amount === Number(amountAtomic)) ?? -1;
      if (transferIndex >= 0) {
        const inspected = await inspectHbarTransfer({ network: 'hedera:testnet', asset: '0.0.0',
          transactionId, transferIndex, payer, payee, amountAtomic,
          feePayer: String(requirements.extra.feePayer) }, mirrorUrl);
        if (inspected.state !== 'CONFIRMED') throw new Error('Mirror transfer does not satisfy strict HBAR inspection.');
        const evidence = { kind: 'AFFILIATED_X402_TESTNET_RAIL_PROBE', classification: 'SAME_OPERATOR_INTERNAL_TRANSFER',
          customerRevenue: false, paidVerificationJob: false, x402Version: 2,
          scheme: 'exact', network: 'hedera:testnet', asset: '0.0.0',
          payer, payee, amountAtomic, facilitatorVerified: true, facilitatorSettled: true,
          transactionId, mirror: inspected, observedAt: new Date().toISOString() };
        await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`, { mode: 0o644, flag: 'wx' });
        await writeFile(statePath, JSON.stringify({ status: 'MIRROR_CONFIRMED', transactionId,
          evidencePath, at: new Date().toISOString() }, null, 2), { mode: 0o600 });
        process.stdout.write(`${JSON.stringify({ status: 'CONFIRMED_SAME_OPERATOR_INTERNAL_TRANSFER',
          transactionId, mirrorUrl: inspected.mirrorUrl, amountAtomic, evidencePath })}\n`);
        return;
      }
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  throw new Error('Facilitator settled but mirror observation is pending; inspect the one-shot marker.');
}

void main().catch(() => { process.stderr.write('One-shot x402 probe did not complete; inspect .local marker. No credentials were logged.\n'); process.exitCode = 1; });
