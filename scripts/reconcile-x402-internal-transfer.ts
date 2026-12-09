/** Observe an already settled internal x402 transfer. Never signs or sends. */
import { config } from 'dotenv';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod';
import { discoverHederaFacilitatorTerms } from '../packages/core/src/x402.ts';
import { inspectHbarTransfer } from '../packages/core/src/hedera-payment.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const statePath = resolve(process.cwd(), '.local/x402-internal-transfer-attempt.json');
const evidencePath = resolve(process.cwd(), 'evidence/x402-affiliated-transfer-2026-12-09.json');
const stateSchema = z.object({ status: z.literal('FACILITATOR_SETTLED_MIRROR_PENDING'),
  payer: z.string().regex(/^\d+\.\d+\.\d+$/), payee: z.string().regex(/^\d+\.\d+\.\d+$/),
  amountAtomic: z.literal('100000'), payloadDigest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
  transactionId: z.string().regex(/^\d+\.\d+\.\d+-\d+-\d+$/), at: z.iso.datetime() }).strict();

async function main() {
  const marker = stateSchema.parse(JSON.parse(await readFile(statePath, 'utf8')) as unknown);
  const mirror = process.env.HEDERA_MIRROR_NODE_URL;
  const facilitator = process.env.X402_FACILITATOR_URL;
  if (!mirror || !facilitator || marker.payer !== process.env.HEDERA_AGENT_ACCOUNT_ID ||
      marker.payee !== process.env.HEDERA_VERIFIER_ACCOUNT_ID) throw new Error('Internal transfer configuration changed.');
  const terms = await discoverHederaFacilitatorTerms(facilitator);
  const base = new URL(mirror);
  if (base.protocol !== 'https:' || base.hostname !== 'testnet.mirrornode.hedera.com' || base.pathname !== '/' ||
      base.username || base.password || base.port || base.search || base.hash) throw new Error('Unsupported mirror URL.');
  const url = new URL(`/api/v1/transactions/${marker.transactionId}`, base);
  const response = await fetch(url, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Mirror transaction is unavailable.');
  const data = await response.json() as { transactions?: Array<{ transaction_id?: string; transfers?: Array<{ account?: string; amount?: number }> }> };
  const transaction = data.transactions?.find(item => item.transaction_id === marker.transactionId);
  const transferIndex = transaction?.transfers?.findIndex(item => item.account === marker.payee &&
    item.amount === Number(marker.amountAtomic)) ?? -1;
  if (transferIndex < 0) throw new Error('Expected payee transfer not found.');
  const inspected = await inspectHbarTransfer({ network: 'hedera:testnet', asset: '0.0.0',
    transactionId: marker.transactionId, transferIndex, payer: marker.payer,
    payee: marker.payee, amountAtomic: marker.amountAtomic, feePayer: terms.feePayer }, mirror);
  if (inspected.state !== 'CONFIRMED') throw new Error('Sponsored transfer failed strict mirror validation.');
  const evidence = { kind: 'AFFILIATED_X402_TESTNET_RAIL_PROBE', classification: 'SAME_OPERATOR_INTERNAL_TRANSFER',
    customerRevenue: false, paidVerificationJob: false, x402Version: 2,
    scheme: 'exact', network: 'hedera:testnet', asset: '0.0.0', payer: marker.payer,
    payee: marker.payee, feePayer: terms.feePayer, amountAtomic: marker.amountAtomic,
    facilitatorVerified: true, facilitatorSettled: true, transactionId: marker.transactionId,
    mirror: inspected, observedAt: new Date().toISOString() };
  await writeFile(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`, { mode: 0o644, flag: 'wx' });
  await writeFile(statePath, JSON.stringify({ status: 'MIRROR_CONFIRMED',
    transactionId: marker.transactionId, evidencePath, at: new Date().toISOString() }, null, 2), { mode: 0o600 });
  process.stdout.write(`${JSON.stringify({ status: 'CONFIRMED_SAME_OPERATOR_INTERNAL_TRANSFER',
    transactionId: marker.transactionId, mirrorUrl: inspected.mirrorUrl,
    amountAtomic: marker.amountAtomic, evidencePath })}\n`);
}

void main().catch(() => { process.stderr.write('x402 mirror reconciliation failed; original marker retained. No payment was sent.\n'); process.exitCode = 1; });
