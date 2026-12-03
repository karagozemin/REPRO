import { config } from 'dotenv';
import { resolve } from 'node:path';
import { AccountInfoQuery, Client, Hbar, PrivateKey, TopicCreateTransaction } from '@hashgraph/sdk';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (!process.argv.includes('--create')) throw new Error('Pass --create to authorize one testnet topic creation.');
  if (process.env.HEDERA_HCS_TOPIC_ID) throw new Error('HEDERA_HCS_TOPIC_ID is already set; refusing duplicate creation.');
  if (process.env.HEDERA_NETWORK !== 'testnet') throw new Error('Only Hedera testnet is enabled.');
  const accountId = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const rawKey = process.env.HEDERA_AGENT_PRIVATE_KEY;
  const keyType = process.env.HEDERA_AGENT_KEY_TYPE;
  if (!accountId || !/^\d+\.\d+\.\d+$/.test(accountId) || !rawKey || !['ECDSA', 'ED25519'].includes(keyType ?? '')) throw new Error('Hedera account, key, or key type is missing or invalid.');
  const key = keyType === 'ECDSA' ? PrivateKey.fromStringECDSA(rawKey) : PrivateKey.fromStringED25519(rawKey);
  const client = Client.forTestnet().setOperator(accountId, key);
  try {
    const info = await new AccountInfoQuery().setAccountId(accountId).execute(client);
    if (info.key?.toString() !== key.publicKey.toString()) throw new Error('Configured key does not match account key; refusing transaction.');
    const response = await new TopicCreateTransaction()
      .setTopicMemo('REPRO receipt commitments v1')
      .setAdminKey(key.publicKey)
      .setSubmitKey(key.publicKey)
      .setMaxTransactionFee(new Hbar(1))
      .execute(client);
    const receipt = await response.getReceipt(client);
    if (!receipt.topicId) throw new Error('Transaction completed without topic ID; reconcile transaction before retry.');
    process.stdout.write(`${JSON.stringify({ network: 'testnet', topicId: receipt.topicId.toString(), transactionId: response.transactionId.toString(), status: receipt.status.toString() })}\n`);
    process.stdout.write('Set HEDERA_HCS_TOPIC_ID in .env and record the transaction in docs/deployments.md.\n');
  } finally { client.close(); }
}
void main().catch(() => { process.stderr.write('HCS provisioning failed or is ambiguous. Inspect network state before retry; no key was logged.\n'); process.exitCode = 1; });
