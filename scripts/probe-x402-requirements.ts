import { config } from 'dotenv';
import { resolve } from 'node:path';
import { buildHederaExactRequirements } from '../packages/core/src/x402-server.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const payTo = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const facilitatorUrl = process.env.X402_FACILITATOR_URL;
  if (!payTo || !facilitatorUrl) throw new Error('Hedera testnet account and facilitator are required.');
  // Protocol compatibility probe only: this is not a business quote or payment.
  const requirement = await buildHederaExactRequirements({ facilitatorUrl, payTo, amountAtomic: '100000', maxTimeoutSeconds: 300 });
  process.stdout.write(`${JSON.stringify({ scheme: requirement.scheme, network: requirement.network, asset: requirement.asset, amountAtomic: requirement.amount, payTo: requirement.payTo, feePayerPresent: !!requirement.extra?.feePayer, protocolProbeOnly: true, paymentSettled: false }, null, 2)}\n`);
}

void main().catch(() => { process.stderr.write('x402 requirement probe failed; no payment was attempted.\n'); process.exitCode = 1; });
