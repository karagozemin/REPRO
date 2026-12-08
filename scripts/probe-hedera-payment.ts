import { config } from 'dotenv';
import { resolve } from 'node:path';
import { inspectHbarTransfer, type HbarTransferExpectation } from '../packages/core/src/hedera-payment.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const account = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const mirror = process.env.HEDERA_MIRROR_NODE_URL;
  if (!account || !mirror) throw new Error('Hedera public configuration unavailable.');
  // Actual observed testnet funding transaction, never classified as revenue.
  const funding: HbarTransferExpectation = { network: 'hedera:testnet', asset: '0.0.0',
    transactionId: '0.0.2-1796570884-315623817', transferIndex: 1,
    payer: '0.0.2', payee: account, amountAtomic: '100000000000' };
  const confirmed = await inspectHbarTransfer(funding, mirror);
  if (confirmed.state !== 'CONFIRMED') throw new Error('Historical testnet funding was not confirmed by the mirror.');
  const topicCreation = await inspectHbarTransfer({ ...funding,
    transactionId: '0.0.11764517-1796574225-178989752' }, mirror);
  if (topicCreation.state !== 'INVALID') throw new Error('HCS topic creation was misclassified as customer payment.');
  process.stdout.write(`${JSON.stringify({ funding: 'CONFIRMED_NON_CUSTOMER_FUNDING',
    transactionId: confirmed.transactionId, transferIndex: confirmed.transferIndex,
    consensusTimestamp: confirmed.consensusTimestamp, amountTinybar: confirmed.amountAtomic,
    mirrorUrl: confirmed.mirrorUrl, topicCreationAsPayment: topicCreation.state,
    customerRevenue: 'NOT_CLAIMED' })}\n`);
}
void main().catch(() => { process.stderr.write('Hedera payment probe failed; no credentials were logged.\n'); process.exitCode = 1; });
