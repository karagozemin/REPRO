'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import type { Receipt } from '../../../../../packages/core/src/index';

type Verification = { integrity: string; signerIdentity: string; chain: string; reproducibility: string; independence: string };

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [source, setSource] = useState<'PUBLISHED' | 'BROWSER_SESSION' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored = sessionStorage.getItem(`repro:fixture:${id}`);
        if (stored) {
          const value = JSON.parse(stored) as Receipt;
          const response = await fetch('/api/fixture/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) });
          const checked = await response.json() as Verification;
          if (active) { setReceipt(value); setVerification(checked); setSource('BROWSER_SESSION'); }
          return;
        }
        const response = await fetch(`/api/public-receipts/${encodeURIComponent(id)}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(response.status === 404 ? 'No published receipt has this ID.' : 'Published receipt verification is unavailable.');
        const data = await response.json() as { receipt: Receipt; verification: Verification };
        if (active) { setReceipt(data.receipt); setVerification(data.verification); setSource('PUBLISHED'); }
      } catch (failure) {
        if (active) setError(failure instanceof Error ? failure.message : 'Receipt unavailable.');
      }
    }
    void load();
    return () => { active = false; };
  }, [id]);

  const remote = receipt?.payload.mode === 'REMOTE_PUBLIC_REPO_TEST';
  const spec = receipt?.payload.spec;
  const execution = receipt?.payload.execution;
  const mirrorBase = 'https://testnet.mirrornode.hedera.com';
  const anchor = receipt?.anchor;

  return <main className="shell inner">
    <div className="eyebrow">03 / PUBLIC EVIDENCE · HEDERA TESTNET</div>
    <h1>Evidence,<br/><em>with limits.</em></h1>
    <p className="intro">Check integrity, operator identity and HCS confirmation separately. An attestation does not establish independent execution or software safety.</p>
    {error && <div role="alert" className="notice">{error} <a href="/receipts">Browse published proofs →</a> or <a href="/receipts/verify">verify your JSON →</a></div>}
    {receipt && <>
      <div className="panel result">
        <div className="panel-title"><span>{source === 'PUBLISHED' ? 'PUBLISHED RECEIPT' : 'BROWSER SESSION RECEIPT'} / {receipt.payload.receiptId.slice(0, 8)}</span><span>{new Date(receipt.payload.issuedAt).toLocaleString()}</span></div>
        <div className="verdict">{receipt.payload.verdict}</div>
        <div className="metric"><span>Signature integrity</span><strong>{verification?.integrity ?? 'CHECKING'}</strong></div>
        <div className="metric"><span>REPRO operator key</span><strong>{verification?.signerIdentity ?? 'CHECKING'}</strong></div>
        <div className="metric"><span>HCS confirmation</span><strong>{verification?.chain ?? 'CHECKING'}</strong></div>
        <div className="metric"><span>Independent corroboration</span><strong>{verification?.independence ?? 'NOT_CLAIMED'}</strong></div>
        <div className="metric"><span>Independent rerun</span><strong>{verification?.reproducibility ?? 'NOT_CHECKED'}</strong></div>
        <div className="metric"><span>Customer payment</span><strong>{receipt.payload.payments.customerTx ?? 'NONE'}</strong></div>
      </div>
      <div className="panel"><div className="panel-title"><span>PINNED EVIDENCE</span><span>{remote ? 'E2B / PUBLIC REPOSITORY' : 'REPRO / OWNED FIXTURE'}</span></div>
        <dl>
          {remote && spec && 'repository' in spec && <><dt>Repository</dt><dd>{spec.repository}</dd><dt>Commit</dt><dd>{spec.commit}</dd><dt>Tree SHA</dt><dd>{spec.treeSha}</dd></>}
          {!remote && spec && 'fixtureDigest' in spec && <><dt>Fixture digest</dt><dd>{spec.fixtureDigest}</dd><dt>Assertion</dt><dd>{receipt.payload.mode === 'OWNED_FIXTURE' ? `${receipt.payload.assertion.actual} vs expected ${receipt.payload.assertion.expected}` : '—'}</dd></>}
          <dt>Spec hash</dt><dd>{spec?.specHash}</dd>
          <dt>Output hash</dt><dd>{execution?.outputHash}</dd>
          <dt>Receipt hash</dt><dd>{receipt.payloadHash}</dd>
          <dt>Environment</dt><dd>{execution && ('nodeVersion' in execution ? `Node ${execution.nodeVersion}` : execution.environment)}</dd>
        </dl>
        <a className="button" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(receipt, null, 2))}`} download={`repro-receipt-${id}.json`}>Download signed JSON ↗</a>
      </div>
      {anchor && <div className="panel"><div className="panel-title"><span>HEDERA / AUDIT TRAIL</span><span>{verification?.chain ?? 'CHECKING'}</span></div><div className="metric"><span>Topic</span><strong>{anchor.topicId}</strong></div><div className="metric"><span>Sequence</span><strong>{anchor.sequenceNumber}</strong></div><div className="metric"><span>Transaction</span><strong>{anchor.transactionId}</strong></div><p><a href={`${mirrorBase}/api/v1/topics/${anchor.topicId}/messages/${anchor.sequenceNumber}`} target="_blank" rel="noreferrer">Inspect HCS message ↗</a> · <a href={`${mirrorBase}/api/v1/transactions/${anchor.transactionId}`} target="_blank" rel="noreferrer">Inspect transaction ↗</a></p></div>}
      <div className="notice">{source === 'PUBLISHED' ? 'This is a published, unpaid operator-run receipt. The page rechecks its signature and HCS reference on load.' : 'This free fixture receipt is stored only in this browser session and has no HCS anchor.'} No independent verifier or customer payment is claimed.</div>
    </>}
  </main>;
}
