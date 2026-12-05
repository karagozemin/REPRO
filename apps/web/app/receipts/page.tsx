'use client';
import { useEffect, useState } from 'react';

type Published = { id: string; title: string; mode: string; verdict: string; issuedAt: string; payloadHash: string; integrity: string; signerIdentity: string; chain: string };

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Published[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/public-receipts', { cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error(); return response.json() as Promise<{ receipts: Published[] }>; })
      .then(data => setReceipts(data.receipts))
      .catch(() => setError('Published evidence is unavailable. No cached verification was substituted.'));
  }, []);
  return <main className="shell inner"><div className="eyebrow">PUBLIC RECEIPTS / LIVE VERIFICATION</div><h1>Inspect the<br/><em>proof.</em></h1><p className="intro">These two unpaid operator-run receipts were signed and committed to Hedera testnet HCS. Every visit checks the signature and mirror node. A passing test is an observed result, not independent assurance.</p>
    {error && <div className="notice" role="alert">{error}</div>}
    {!receipts && !error && <div className="notice" role="status">Checking published receipts and HCS references…</div>}
    {receipts?.map(item => <a className="doc-card proof-card" href={`/receipts/${item.id}`} key={item.id}><span>{item.mode.replaceAll('_', ' ')} / {new Date(item.issuedAt).toLocaleDateString()}</span><strong>{item.title}</strong><span>VERDICT {item.verdict} · SIGNATURE {item.integrity} · HCS {item.chain}</span><span>{item.payloadHash.slice(0, 26)}… →</span></a>)}
    <div className="notice">No customer payment, independent verifier, or realized revenue is represented by these examples. <a href="/receipts/verify">Verify your own receipt JSON →</a></div>
  </main>;
}
