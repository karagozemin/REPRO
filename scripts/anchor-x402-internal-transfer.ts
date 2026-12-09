/** One-shot HCS commitment for an already confirmed same-operator x402 rail probe. */
import { config } from 'dotenv';
import { mkdir, open, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AccountInfoQuery, Client, Hbar, PrivateKey, TopicMessageSubmitTransaction } from '@hashgraph/sdk';
import { canonical, digest } from '../packages/core/src/index.ts';
import { inspectHbarTransfer } from '../packages/core/src/hedera-payment.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const sourcePath = resolve(process.cwd(), 'evidence/x402-affiliated-transfer-2026-12-09.json');
const outputPath = resolve(process.cwd(), 'evidence/x402-affiliated-hcs-2026-12-09.json');
const intentPath = resolve(process.cwd(), '.local/hcs-affiliated-x402-intent.json');
const txPattern = /^\d+\.\d+\.\d+-\d+-\d+$/;

async function mirrorProof(topic: string, sequence: number, txId: string, expectedMessage: string) {
  const mirror = new URL(process.env.HEDERA_MIRROR_NODE_URL ?? '');
  if (mirror.protocol !== 'https:' || mirror.hostname !== 'testnet.mirrornode.hedera.com' ||
      mirror.pathname !== '/' || mirror.port || mirror.username || mirror.password || mirror.search || mirror.hash)
    throw new Error('Unsupported mirror endpoint.');
  const [messageResponse, transactionResponse] = await Promise.all([
    fetch(new URL(`/api/v1/topics/${topic}/messages/${sequence}`, mirror), { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
    fetch(new URL(`/api/v1/transactions/${txId}`, mirror), { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
  ]);
  if (!messageResponse.ok || !transactionResponse.ok) return null;
  const message = await messageResponse.json() as { message?: string; topic_id?: string; sequence_number?: number; consensus_timestamp?: string };
  const transactions = await transactionResponse.json() as { transactions?: Array<{ transaction_id?: string; name?: string; result?: string; entity_id?: string; consensus_timestamp?: string }> };
  const tx = transactions.transactions?.find(row => row.transaction_id === txId && row.name === 'CONSENSUSSUBMITMESSAGE' && row.result === 'SUCCESS' && row.entity_id === topic);
  if (!tx || message.topic_id !== topic || message.sequence_number !== sequence ||
      message.consensus_timestamp !== tx.consensus_timestamp ||
      Buffer.from(message.message ?? '', 'base64').toString('utf8') !== expectedMessage)
    throw new Error('HCS message or transaction differs from the exact committed event.');
  return { sequenceNumber: sequence, transactionId: txId,
    consensusTimestamp: message.consensus_timestamp, topicId: topic };
}

async function main() {
  if (process.argv[2] !== '--submit-once') throw new Error('Pass --submit-once for one HCS transaction.');
  if (process.env.HEDERA_NETWORK !== 'testnet' || process.env.HEDERA_AGENT_KEY_TYPE !== 'ECDSA') throw new Error('Testnet ECDSA operator required.');
  const account = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const topic = process.env.HEDERA_HCS_TOPIC_ID;
  const privateKey = process.env.HEDERA_AGENT_PRIVATE_KEY;
  if (!account || !topic || !privateKey || !/^\d+\.\d+\.\d+$/.test(account) ||
      !/^\d+\.\d+\.\d+$/.test(topic)) throw new Error('Hedera HCS configuration incomplete.');
  const source = JSON.parse(await readFile(sourcePath, 'utf8')) as {
    kind?: string; classification?: string; customerRevenue?: boolean; paidVerificationJob?: boolean;
    transactionId?: string; payer?: string; payee?: string; amountAtomic?: string;
    feePayer?: string; mirror?: { transferIndex?: number; state?: string };
  };
  if (source.kind !== 'AFFILIATED_X402_TESTNET_RAIL_PROBE' || source.classification !== 'SAME_OPERATOR_INTERNAL_TRANSFER' ||
      source.customerRevenue !== false || source.paidVerificationJob !== false ||
      !source.transactionId || !txPattern.test(source.transactionId) || source.payer !== account ||
      !source.payee || !/^\d+\.\d+\.\d+$/.test(source.payee) ||
      source.payee !== process.env.HEDERA_VERIFIER_ACCOUNT_ID || !source.feePayer ||
      source.amountAtomic !== '100000' || source.mirror?.state !== 'CONFIRMED' ||
      !Number.isSafeInteger(source.mirror.transferIndex)) throw new Error('Internal transfer evidence is not valid for HCS anchoring.');
  const transferIndex = source.mirror.transferIndex as number;
  const checked = await inspectHbarTransfer({ network: 'hedera:testnet', asset: '0.0.0',
    transactionId: source.transactionId, transferIndex, payer: account, payee: source.payee,
    amountAtomic: source.amountAtomic, feePayer: source.feePayer },
  process.env.HEDERA_MIRROR_NODE_URL ?? '');
  if (checked.state !== 'CONFIRMED') throw new Error('The original transfer is not confirmed on the mirror.');
  const event = { schemaVersion: '1.0', event: 'SAME_OPERATOR_X402_TRANSFER',
    classification: 'INTERNAL_TRANSFER', network: 'hedera:testnet', asset: '0.0.0',
    transferTransactionId: source.transactionId, payer: account, payee: source.payee,
    amountAtomic: source.amountAtomic, evidenceHash: digest(canonical(source)) };
  const message = canonical(event);
  if (Buffer.byteLength(message) > 1024) throw new Error('HCS event exceeds one message.');
  await mkdir(resolve(process.cwd(), '.local'), { recursive: true, mode: 0o700 });
  if (await readFile(intentPath, 'utf8').then(() => true).catch(() => false) ||
      await readFile(outputPath, 'utf8').then(() => true).catch(() => false))
    throw new Error('HCS intent or output exists; inspect chain before another submission.');
  const key = PrivateKey.fromStringECDSA(privateKey);
  const client = Client.forTestnet().setOperator(account, key);
  try {
    const accountInfo = await new AccountInfoQuery().setAccountId(account).execute(client);
    if (accountInfo.key?.toString() !== key.publicKey.toString()) throw new Error('Operator key does not match chain account.');
    const intent = await open(intentPath, 'wx', 0o600);
    await intent.writeFile(`${JSON.stringify({ status: 'STARTED', topicId: topic,
      eventHash: digest(message), transferTransactionId: source.transactionId })}\n`);
    await intent.close();
    const response = await new TopicMessageSubmitTransaction().setTopicId(topic).setMessage(message)
      .setMaxTransactionFee(new Hbar(0.5)).execute(client);
    const receipt = await response.getReceipt(client);
    const record = await response.getRecord(client);
    if (receipt.status.toString() !== 'SUCCESS' || !receipt.topicSequenceNumber)
      throw new Error('HCS result ambiguous; inspect the one-shot intent before retrying.');
    const transactionId = response.transactionId.toString().replace('@', '-').replace(/\.(\d+)$/, '-$1');
    const sequence = Number(receipt.topicSequenceNumber.toString());
    if (!txPattern.test(transactionId) || !Number.isSafeInteger(sequence) || sequence < 1)
      throw new Error('Invalid HCS transaction details.');
    await writeFile(intentPath, `${JSON.stringify({ status: 'SUBMITTED', topicId: topic,
      eventHash: digest(message), transactionId, sequence })}\n`, { mode: 0o600 });
    let proof = null;
    for (let i = 0; i < 12 && !proof; i++) {
      if (i) await new Promise(done => setTimeout(done, 1500));
      proof = await mirrorProof(topic, sequence, transactionId, message);
    }
    if (!proof || proof.consensusTimestamp !== record.consensusTimestamp.toString())
      throw new Error('HCS transaction submitted but mirror confirmation is pending or differs.');
    const evidence = { kind: 'AFFILIATED_X402_HCS_EVENT', event, eventHash: digest(message),
      anchor: { network: 'hedera:testnet', ...proof }, mirrorVerification: 'CONFIRMED',
      customerRevenue: false, paidVerificationJob: false, observedAt: new Date().toISOString() };
    await writeFile(outputPath, `${JSON.stringify(evidence, null, 2)}\n`, { mode: 0o644, flag: 'wx' });
    await writeFile(intentPath, `${JSON.stringify({ status: 'MIRROR_CONFIRMED', transactionId,
      sequence, outputPath })}\n`, { mode: 0o600 });
    process.stdout.write(`${JSON.stringify({ status: 'CONFIRMED', topicId: topic, sequence,
      transactionId, mirrorUrl: `https://testnet.mirrornode.hedera.com/api/v1/topics/${topic}/messages/${sequence}` })}\n`);
  } finally { client.close(); }
}

void main().catch(() => { process.stderr.write('HCS economic-event anchor incomplete; inspect .local intent and chain before any retry. No key was logged.\n'); process.exitCode = 1; });
