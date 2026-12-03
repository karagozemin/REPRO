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
  return <main className="shell inner"><div className="eyebrow">RECEIPT INTEGRITY / PUBLIC TOOL</div><h1>Verify the<br/><em>artifact.</em></h1><p className="intro">Upload a REPRO fixture receipt JSON. The check recomputes its canonical hash and signature. The embedded signer key is not an independently trusted identity.</p><div className="panel"><label>Receipt JSON<input type="file" accept="application/json,.json" onChange={e => void load(e.target.files?.[0])}/></label></div>{error && <div className="notice" role="alert">{error}</div>}{result && <div className="panel" role="status">{Object.entries(result).map(([key,value])=><div className="metric" key={key}><span>{key}</span><strong>{value}</strong></div>)}</div>}</main>;
}
