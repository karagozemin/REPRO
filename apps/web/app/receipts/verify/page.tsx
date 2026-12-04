'use client';
import { useState } from 'react';
export default function VerifyReceipt() {
  const [result, setResult] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  async function load(file?: File) {
    if (!file) return;
    setError(''); setResult(null);
    try {
      if (file.size > 100_000) throw new Error('Receipt too large.');
      const receipt = JSON.parse(await file.text());
      const response = await fetch('/api/fixture/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(receipt) });
      setResult(await response.json());
    } catch { setError('Invalid or unreadable JSON receipt.'); }
  }
  return <main className="shell inner"><div className="eyebrow">RECEIPT INTEGRITY / PUBLIC TOOL</div><h1>Verify the<br/><em>artifact.</em></h1><p className="intro">Upload a REPRO receipt JSON. The check recomputes its canonical hash and signature, compares the signer with REPRO&apos;s published key, and checks HCS when an anchor is present. Reproducibility and independent verification remain separate.</p><div className="panel"><label>Receipt JSON<input type="file" accept="application/json,.json" onChange={e => void load(e.target.files?.[0])}/></label><p>Remote execution example: <a href="https://raw.githubusercontent.com/karagozemin/REPRO/main/evidence/remote-pass-hcs-receipt-2026-12-07.json" download>download the signed, HCS-anchored E2B PASS receipt ↗</a>, then upload it here. It records REPRO&apos;s own public test file, with no payment or independent verifier.</p><p>Owned fixture example: <a href="https://raw.githubusercontent.com/karagozemin/REPRO/main/evidence/owned-fixture-hcs-2026-12-07.json" download>download the HCS-anchored fixture receipt ↗</a>.</p></div>{error && <div className="notice" role="alert">{error}</div>}{result && <div className="panel" role="status">{Object.entries(result).map(([key,value])=><div className="metric" key={key}><span>{key}</span><strong>{value}</strong></div>)}</div>}</main>;
}
