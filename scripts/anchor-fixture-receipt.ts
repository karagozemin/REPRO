import { config } from 'dotenv';
import { open, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AccountInfoQuery, Client, Hbar, PrivateKey, TopicMessageSubmitTransaction } from '@hashgraph/sdk';
import { canonical, signerFromPkcs8, verifyReceipt, type Receipt } from '../packages/core/src/index.js';
import { receiptAnchorMessage, verifyHcsAnchor } from '../packages/core/src/hcs.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const path = process.argv[2];
  if (!path || !process.argv.includes('--submit')) throw new Error('Usage: pnpm anchor:receipt path/to/receipt.json --submit');
  if (process.env.HEDERA_NETWORK !== 'testnet') throw new Error('Only Hedera testnet is supported.');
  const account = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const topic = process.env.HEDERA_HCS_TOPIC_ID;
  const raw = process.env.HEDERA_AGENT_PRIVATE_KEY;
  const type = process.env.HEDERA_AGENT_KEY_TYPE;
  const signer = process.env.RECEIPT_SIGNING_PRIVATE_KEY ? signerFromPkcs8(process.env.RECEIPT_SIGNING_PRIVATE_KEY) : null;
  if (!account || !/^\d+\.\d+\.\d+$/.test(account) || !topic || !/^\d+\.\d+\.\d+$/.test(topic) || !raw || !['ECDSA', 'ED25519'].includes(type ?? '') || !signer) throw new Error('Hedera or receipt signer configuration is incomplete.');
  const receipt = JSON.parse(await readFile(path, 'utf8')) as Receipt;
  if (receipt.anchor || !['OWNED_FIXTURE', 'REMOTE_PUBLIC_REPO_TEST'].includes(receipt.payload?.mode) || receipt.payload.payments.customerTx !== null || receipt.payload.payments.inputTxs.length !== 0 || verifyReceipt(receipt, signer.publicKey).integrity !== 'VALID' || verifyReceipt(receipt, signer.publicKey).signerIdentity !== 'MATCHED') throw new Error('Only an unanchored, signed, unpaid REPRO receipt can be submitted.');
  const key = type === 'ECDSA' ? PrivateKey.fromStringECDSA(raw) : PrivateKey.fromStringED25519(raw);
  const client = Client.forTestnet().setOperator(account, key);
  try {
    const info = await new AccountInfoQuery().setAccountId(account).execute(client);
    if (info.key?.toString() !== key.publicKey.toString()) throw new Error('Configured Hedera key does not match account; refusing transaction.');
    const message = receiptAnchorMessage(receipt);
    if (Buffer.byteLength(message) > 1024) throw new Error('HCS event exceeds one-message limit.');
    // An intent survives ambiguous SDK failures and prevents blind local replay.
    const intent = resolve(process.cwd(), '.local', `hcs-intent-${receipt.payloadHash.slice(7)}.json`);
    const guard = await open(intent, 'wx', 0o600);
    await guard.writeFile(`${JSON.stringify({ state: 'STARTED', receiptHash: receipt.payloadHash, topicId: topic })}\n`);
    await guard.close();
    const response = await new TopicMessageSubmitTransaction().setTopicId(topic).setMessage(message).setMaxTransactionFee(new Hbar(0.5)).execute(client);
    const result = await response.getReceipt(client);
    const record = await response.getRecord(client);
    if (result.status.toString() !== 'SUCCESS' || !result.topicSequenceNumber) throw new Error('Submission state ambiguous; inspect the transaction before retrying.');
    const transactionId = response.transactionId.toString();
    const [payer, time] = transactionId.split('@');
    if (!payer || !time) throw new Error('Unexpected transaction ID; inspect network before retrying.');
    const anchor = { network: 'hedera:testnet' as const, topicId: topic, sequenceNumber: Number(result.topicSequenceNumber.toString()), transactionId: `${payer}-${time.replace('.', '-')}`, consensusTimestamp: record.consensusTimestamp.toString() };
    const anchored: Receipt = { ...receipt, anchor };
    await writeFile(intent, `${JSON.stringify({ state: 'SUBMITTED', receiptHash: receipt.payloadHash, topicId: topic, transactionId: anchor.transactionId })}\n`, { mode: 0o600 });
    const output = resolve(process.cwd(), '.local', `anchored-receipt-${receipt.payload.receiptId}.json`);
    await writeFile(output, `${canonical(anchored)}\n`, { mode: 0o600 });
    let chain: string = 'UNAVAILABLE';
    for (let attempt = 0; attempt < 10 && chain === 'UNAVAILABLE'; attempt++) {
      if (attempt) await new Promise(done => setTimeout(done, 1500));
      chain = await verifyHcsAnchor(anchored, topic, process.env.HEDERA_MIRROR_NODE_URL ?? 'https://testnet.mirrornode.hedera.com');
    }
    process.stdout.write(`${JSON.stringify({ receiptId: receipt.payload.receiptId, payloadHash: receipt.payloadHash, topicId: topic, transactionId: anchored.anchor?.transactionId, sequenceNumber: anchored.anchor?.sequenceNumber, consensusTimestamp: anchored.anchor?.consensusTimestamp, mirrorVerification: chain, localOutput: output })}\n`);
    if (chain === 'CONFIRMED') await writeFile(intent, `${JSON.stringify({ state: 'CONFIRMED', receiptHash: receipt.payloadHash, topicId: topic, transactionId: anchor.transactionId, sequenceNumber: anchor.sequenceNumber })}\n`, { mode: 0o600 });
    if (chain !== 'CONFIRMED') process.exitCode = 1;
  } finally { client.close(); }
}
void main().catch(() => { process.stderr.write('Receipt anchor failed or is ambiguous. Inspect Hedera before retrying; no key was logged.\n'); process.exitCode = 1; });
