export const dynamic = 'force-dynamic';
const accountPattern = /^\d+\.\d+\.\d+$/;
const txPattern = /^\d+\.\d+\.\d+-\d+-\d+$/;
export async function GET() {
  const account = process.env.HEDERA_AGENT_ACCOUNT_ID;
  const topic = process.env.HEDERA_HCS_TOPIC_ID;
  const tx = process.env.HEDERA_HCS_CREATE_TX_ID;
  const base = process.env.HEDERA_MIRROR_NODE_URL;
  if (!base || !account || !topic || !tx || !accountPattern.test(account) || !accountPattern.test(topic) || !txPattern.test(tx)) return Response.json({ code: 'CHAIN_UNAVAILABLE', message: 'Public Hedera evidence configuration is incomplete.' }, { status: 503 });
  try {
    const [accountResponse, txResponse] = await Promise.all([
      fetch(`${base}/api/v1/accounts/${account}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
      fetch(`${base}/api/v1/transactions/${tx}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
    ]);
    if (!accountResponse.ok || !txResponse.ok) throw new Error('Mirror lookup failed');
    const accountData = await accountResponse.json();
    const txData = await txResponse.json();
    const creation = txData.transactions?.find((entry: { name: string; entity_id: string; result: string }) => entry.name === 'CONSENSUSCREATETOPIC' && entry.entity_id === topic && entry.result === 'SUCCESS');
    if (!creation) throw new Error('Topic creation not confirmed');
    return Response.json({ network: 'hedera:testnet', observedAt: new Date().toISOString(), agentAccount: account, accountBalanceTinybar: String(accountData.balance?.balance ?? ''), topicId: topic, creationTransaction: creation.transaction_id, creationConsensusTimestamp: creation.consensus_timestamp, creationFeeTinybar: String(creation.charged_tx_fee), topicCreationConfirmed: true, anchoredReceipts: 'NOT_VERIFIED', externalRevenue: 'NOT_RECONCILED', mirrorTransactionUrl: `${base}/api/v1/transactions/${tx}` });
  } catch { return Response.json({ code: 'CHAIN_UNAVAILABLE', message: 'Hedera mirror evidence unavailable; no cached value substituted.' }, { status: 503 }); }
}
