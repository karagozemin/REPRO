import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AccountCreateTransaction, Client, Hbar, PrivateKey } from '@hashgraph/sdk';
import { exportSignerPkcs8, newSigner } from '../packages/core/src/index.js';

const envPath = resolve(process.cwd(), '.env');
config({ path: envPath, quiet: true });
const accountPattern = /^\d+\.\d+\.\d+$/;
const txPattern = /^\d+\.\d+\.\d+@\d+\.\d+$/;

async function replaceEmptyFields(values: Record<string, string>) {
  const current = await readFile(envPath, 'utf8');
  let next = current;
  for (const [name, value] of Object.entries(values)) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(name) || !/^[A-Za-z0-9._@-]+$/.test(value)) throw new Error('Provisioning value format is invalid.');
    const matches = [...next.matchAll(new RegExp(`^${name}=([^\\r\\n]*)$`, 'gm'))];
    if (matches.length > 1 || matches[0]?.[1]) throw new Error(`${name} is duplicated or already populated; refusing overwrite.`);
    next = matches.length === 0 ? `${next.trimEnd()}\n${name}=${value}\n` :
      next.replace(new RegExp(`^${name}=$`, 'm'), `${name}=${value}`);
  }
  const temporary = `${envPath}.${randomUUID()}.tmp`;
  await writeFile(temporary, next, { mode: 0o600, flag: 'wx' });
  await rename(temporary, envPath);
}

async function prepare() {
  if (process.env.HEDERA_VERIFIER_PRIVATE_KEY || process.env.VERIFIER_SIGNING_PRIVATE_KEY || process.env.HEDERA_VERIFIER_ACCOUNT_ID) {
    throw new Error('Verifier identity already exists; refusing to replace it.');
  }
  const key = PrivateKey.generateECDSA();
  const raw = key.toStringRaw();
  if (PrivateKey.fromStringECDSA(raw).publicKey.toStringRaw() !== key.publicKey.toStringRaw()) throw new Error('Generated Hedera key self-check failed.');
  const signer = newSigner();
  await replaceEmptyFields({ HEDERA_VERIFIER_PRIVATE_KEY: raw,
    HEDERA_VERIFIER_KEY_TYPE: 'ECDSA', VERIFIER_SIGNING_PRIVATE_KEY: exportSignerPkcs8(signer.privateKey) });
  process.stdout.write(`Verifier ECDSA payment key and separate Ed25519 evidence signer saved only in .env (mode ${((await stat(envPath)).mode & 0o777).toString(8)}).\n`);
  process.stdout.write(`Public verifier evidence key ID: ${signer.keyId}\n`);
}

async function create() {
  if (process.env.HEDERA_NETWORK !== 'testnet' || process.env.HEDERA_AGENT_KEY_TYPE !== 'ECDSA' ||
    !accountPattern.test(process.env.HEDERA_AGENT_ACCOUNT_ID ?? '') ||
    !process.env.HEDERA_AGENT_PRIVATE_KEY || !process.env.HEDERA_VERIFIER_PRIVATE_KEY ||
    process.env.HEDERA_VERIFIER_KEY_TYPE !== 'ECDSA') throw new Error('Verified Hedera testnet account configuration is required.');
  if (process.env.HEDERA_VERIFIER_ACCOUNT_ID) throw new Error('Verifier account already exists.');
  const retry = process.argv.includes('--retry-confirmed-fee-failure');
  if (retry) {
    const oldTx = process.env.HEDERA_VERIFIER_CREATE_TX_ID;
    if (!oldTx || !txPattern.test(oldTx) || process.env.HEDERA_VERIFIER_RETRY_TX_ID)
      throw new Error('No confirmed failed attempt to retry, or retry already submitted.');
    const oldSlug = oldTx.replace('@', '-').replace(/-(\d+)\.(\d+)$/, '-$1-$2');
    const oldResponse = await fetch(`https://testnet.mirrornode.hedera.com/api/v1/transactions/${oldSlug}`,
      { signal: AbortSignal.timeout(10_000) });
    if (!oldResponse.ok) throw new Error('Previous account-create transaction cannot be reconciled.');
    const observed = await oldResponse.json() as { transactions?: Array<{ result?: string; name?: string; entity_id?: string | null }> };
    const matches = observed.transactions ?? [];
    if (matches.length !== 1 || matches[0]?.name !== 'CRYPTOCREATEACCOUNT' ||
      matches[0]?.result !== 'INSUFFICIENT_TX_FEE' || matches[0]?.entity_id)
      throw new Error('Previous transaction is not a confirmed fee failure; refusing duplicate creation.');
  } else if (process.env.HEDERA_VERIFIER_CREATE_TX_ID)
    throw new Error('Previous create transaction exists; reconcile it before retry.');
  const payerKey = PrivateKey.fromStringECDSA(process.env.HEDERA_AGENT_PRIVATE_KEY);
  const verifierKey = PrivateKey.fromStringECDSA(process.env.HEDERA_VERIFIER_PRIVATE_KEY);
  const accountId = process.env.HEDERA_AGENT_ACCOUNT_ID!;
  const mirror = new URL(`/api/v1/accounts/${accountId}`, process.env.HEDERA_MIRROR_NODE_URL ?? 'https://testnet.mirrornode.hedera.com');
  if (mirror.hostname !== 'testnet.mirrornode.hedera.com' || mirror.protocol !== 'https:') throw new Error('Only the official testnet mirror is allowed.');
  const observed = await fetch(mirror, { signal: AbortSignal.timeout(10_000) });
  if (!observed.ok) throw new Error('Payer mirror lookup unavailable.');
  const body = await observed.json() as { key?: { key?: string }; balance?: { balance?: number }; deleted?: boolean };
  if (body.deleted || body.key?.key?.toLowerCase() !== payerKey.publicKey.toStringRaw().toLowerCase() ||
    !Number.isSafeInteger(body.balance?.balance) || (body.balance?.balance ?? 0) < 600_000_000)
    throw new Error('Payer key or minimum testnet balance could not be verified.');
  const client = Client.forTestnet().setOperator(accountId, payerKey);
  try {
    const response = await new AccountCreateTransaction()
      .setKey(verifierKey.publicKey)
      .setInitialBalance(new Hbar(1))
      .setAccountMemo('REPRO affiliated verifier testnet account')
      .setMaxTransactionFee(new Hbar(5))
      .execute(client);
    const txId = response.transactionId.toString();
    if (!txPattern.test(txId)) throw new Error('Unexpected transaction ID; reconcile manually before retry.');
    await replaceEmptyFields({ [retry ? 'HEDERA_VERIFIER_RETRY_TX_ID' : 'HEDERA_VERIFIER_CREATE_TX_ID']: txId });
    const receipt = await response.getReceipt(client);
    if (!receipt.accountId) throw new Error('Account ID absent from receipt; reconcile transaction before retry.');
    await replaceEmptyFields({ HEDERA_VERIFIER_ACCOUNT_ID: receipt.accountId.toString() });
    process.stdout.write(`${JSON.stringify({ network: 'testnet', affiliation: 'SAME_OPERATOR',
      verifierAccountId: receipt.accountId.toString(), createTransactionId: txId,
      status: receipt.status.toString(), initialFundingTinybars: '100000000' })}\n`);
  } finally { client.close(); }
}

async function main() {
  if (process.argv.includes('--prepare') === process.argv.includes('--create')) throw new Error('Pass exactly one of --prepare or --create.');
  if (process.argv.includes('--prepare')) await prepare(); else await create();
}
void main().catch(() => { process.stderr.write('Verifier provisioning stopped. Inspect local public transaction ID before retry; no credentials were logged.\n'); process.exitCode = 1; });
