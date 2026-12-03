import { config } from 'dotenv';
import { resolve } from 'node:path';
import { PrivateKey } from '@hashgraph/sdk';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const accountId = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const privateKey = process.env.HEDERA_AGENT_PRIVATE_KEY;
  const mirror = process.env.HEDERA_MIRROR_NODE_URL;
  if (!accountId || !/^\d+\.\d+\.\d+$/.test(accountId) || !privateKey || !mirror) throw new Error('Missing account, private key, or mirror URL.');
  const response = await fetch(`${mirror.replace(/\/$/, '')}/api/v1/accounts/${accountId}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Mirror account lookup returned HTTP ${response.status}.`);
  const data = await response.json() as { key?: { _type?: string; key?: string } };
  const observed = data.key?.key?.toLowerCase();
  const matches: string[] = [];
  if (observed) {
    for (const [type, parse] of [['ECDSA', PrivateKey.fromStringECDSA], ['ED25519', PrivateKey.fromStringED25519]] as const) {
      try { if (parse(privateKey).publicKey.toStringRaw().toLowerCase() === observed) matches.push(type); } catch { /* wrong key encoding or type */ }
    }
  }
  process.stdout.write(`${JSON.stringify({ network: 'testnet', accountId, mirrorKeyType: data.key?._type ?? null, matchingConfiguredKeyType: matches.length === 1 ? matches[0] : null, accountKeyMatched: matches.length === 1 })}\n`);
}
void main().catch(() => { process.stderr.write('Hedera account inspection failed. No private key was logged.\n'); process.exitCode = 1; });
