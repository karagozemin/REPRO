'use client';

import { useEffect, useState } from 'react';

type Chain = {
  network: string; observedAt: string; agentAccount: string; accountBalanceTinybar: string;
  topicId: string; creationTransaction: string; creationConsensusTimestamp: string;
  creationFeeTinybar: string; topicCreationConfirmed: boolean; anchoredReceipts: string;
  externalRevenue: string; mirrorTransactionUrl: string;
};
type X402Terms = {
  scheme: 'exact'; network: 'hedera:testnet'; x402Version: 2;
  feePayer: string; asset: '0.0.0'; observedAt: string; paymentStatus: 'NOT_ENABLED';
};
type AffiliatedTransfer = {
  status: 'CONFIRMED'; classification: 'SAME_OPERATOR_INTERNAL_TRANSFER';
  payer: string; payee: string; feePayer: string; amountAtomic: string;
  transactionId: string; transferUrl: string; topicId: string; sequenceNumber: number;
  messageUrl: string; hcsTransactionUrl: string; eventHash: string; observedAt: string;
};

export default function Network() {
  const [chain, setChain] = useState<Chain | null>(null);
  const [chainError, setChainError] = useState('');
  const [x402, setX402] = useState<X402Terms | null>(null);
  const [x402Error, setX402Error] = useState('');
  const [affiliated, setAffiliated] = useState<AffiliatedTransfer | null>(null);
  const [affiliatedError, setAffiliatedError] = useState('');
  const [operatorToken, setOperatorToken] = useState('');
  const [sandboxState, setSandboxState] = useState('');

  useEffect(() => {
    void fetch('/api/chain', { cache: 'no-store' }).then(response => {
      if (!response.ok) throw new Error('Chain unavailable');
      return response.json();
    }).then(setChain).catch(() => setChainError('Live Hedera mirror data is unavailable. No stored balance or transaction substituted.'));
    void fetch('/api/x402/capabilities', { cache: 'no-store' }).then(response => {
      if (!response.ok) throw new Error('Facilitator unavailable');
      return response.json();
    }).then(setX402).catch(() => setX402Error('Live x402 facilitator support is unavailable. No payment capability is inferred.'));
    void fetch('/api/chain/affiliated-transfer', { cache: 'no-store' }).then(response => {
      if (!response.ok) throw new Error('Affiliated transfer unavailable');
      return response.json();
    }).then(setAffiliated).catch(() => setAffiliatedError('The affiliated transfer or its HCS event could not be confirmed live.'));
  }, []);

  async function runSmoke() {
    setSandboxState('Running fixed assertion in E2B…');
    try {
      const response = await fetch('/api/sandbox/smoke', { method: 'POST', headers: { authorization: `Bearer ${operatorToken}` } });
      const data = await response.json();
      setSandboxState(response.ok
        ? `E2B sandbox ${data.sandboxId}: assertion ${data.fixturePass ? 'PASS' : 'FAIL'}, outbound network ${data.outboundNetworkDenied ? 'DENIED' : 'OPEN'}`
        : `${data.code}: ${data.message}`);
    } catch { setSandboxState('E2B service unavailable.'); }
  }

  return <main className="shell inner">
    <div className="eyebrow">HEDERA TESTNET / LIVE EVIDENCE</div>
    <h1>What’s on<br/><em>the record.</em></h1>
    <p className="intro">The account and HCS topic are queried from Hedera’s mirror node. <a href="/receipts">Two published unpaid receipts</a> have individually checkable HCS commitments. A separate same-operator x402 transfer and its HCS event are checked below. No customer revenue or purchased verifier result is claimed.</p>
    {chainError && <div role="status" className="notice">{chainError}</div>}
    {chain && <div className="panel result"><div className="panel-title"><span>LIVE MIRROR NODE</span><span>{chain.network}</span></div>
      <div className="metric"><span>Agent account</span><strong>{chain.agentAccount}</strong></div>
      <div className="metric"><span>Current testnet balance</span><strong>{chain.accountBalanceTinybar} tinybar</strong></div>
      <div className="metric"><span>HCS topic</span><strong>{chain.topicId}</strong></div>
      <div className="metric"><span>Topic creation</span><strong>{chain.topicCreationConfirmed ? 'CONFIRMED' : 'UNAVAILABLE'}</strong></div>
      <div className="metric"><span>Creation fee</span><strong>{chain.creationFeeTinybar} tinybar</strong></div>
      <div className="metric"><span>Receipt anchors</span><strong>See individually verified proofs</strong></div>
      <div className="metric"><span>External revenue</span><strong>{chain.externalRevenue}</strong></div>
      <p>Observed {new Date(chain.observedAt).toLocaleString()}. <a href={chain.mirrorTransactionUrl} target="_blank" rel="noreferrer">Inspect creation transaction ↗</a></p>
    </div>}
    <div className="panel"><div className="panel-title"><span>X402 / LIVE FACILITATOR SUPPORT</span><span>READ ONLY</span></div>
      {x402 ? <>
        <div className="metric"><span>Protocol</span><strong>v{x402.x402Version} / {x402.scheme}</strong></div>
        <div className="metric"><span>Network / asset</span><strong>{x402.network} / {x402.asset}</strong></div>
        <div className="metric"><span>Advertised fee payer</span><strong>{x402.feePayer}</strong></div>
        <div className="metric"><span>Customer payment</span><strong>{x402.paymentStatus}</strong></div>
        <p>Observed {new Date(x402.observedAt).toLocaleString()} from the configured facilitator’s live <code>/supported</code> response. The customer purchase endpoint remains disabled; the internal transfer below used a separate one-shot local probe.</p>
      </> : <p role="status">{x402Error || 'Checking the live facilitator…'}</p>}
    </div>
    <div className="panel"><div className="panel-title"><span>AFFILIATED X402 TRANSFER + HCS</span><span>{affiliated?.status ?? 'CHECKING'}</span></div>
      {affiliated ? <>
        <p>One REPRO-controlled account paid another to validate the testnet payment rail. This is an internal transfer, with no customer, paid verifier output or revenue.</p>
        <div className="metric"><span>Agent → affiliated verifier</span><strong>{affiliated.payer} → {affiliated.payee}</strong></div>
        <div className="metric"><span>Amount</span><strong>{affiliated.amountAtomic} tinybar / 0.001 HBAR</strong></div>
        <div className="metric"><span>Facilitator fee payer</span><strong>{affiliated.feePayer}</strong></div>
        <div className="metric"><span>HCS event</span><strong>{affiliated.topicId} / sequence {affiliated.sequenceNumber}</strong></div>
        <div className="metric"><span>Classification</span><strong>SAME OPERATOR / INTERNAL TRANSFER</strong></div>
        <p><a href={affiliated.transferUrl} target="_blank" rel="noreferrer">Inspect transfer ↗</a> · <a href={affiliated.messageUrl} target="_blank" rel="noreferrer">Inspect HCS message ↗</a> · <a href={affiliated.hcsTransactionUrl} target="_blank" rel="noreferrer">Inspect HCS transaction ↗</a></p>
        <p>Live mirror checks completed {new Date(affiliated.observedAt).toLocaleString()}.</p>
      </> : <p role="status">{affiliatedError || 'Checking the transfer and HCS commitment against Hedera’s mirror node…'}</p>}
    </div>
    <div className="panel"><div className="panel-title"><span>E2B / REMOTE EXECUTION</span><span>OPERATOR CONTROL</span></div>
      <p>On 6 December 2026, REPRO created and killed an E2B sandbox. A fixed owned assertion passed and outbound HTTP was denied. This was not a public repository job.</p>
      <p>Operators with an E2B key and auth secret configured on the deployment can rerun the fixed smoke. The token is not saved in the browser.</p>
      <label>Operator token<input type="password" autoComplete="off" value={operatorToken} onChange={event => setOperatorToken(event.target.value)}/></label>
      <button disabled={!operatorToken} onClick={runSmoke}>Run E2B smoke ↗</button>
      {sandboxState && <div className="notice" role="status">{sandboxState}</div>}
    </div>
  </main>;
}
