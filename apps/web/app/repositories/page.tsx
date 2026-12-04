'use client';
import { useState } from 'react';

type Admission = { repository: string; commit: string; treeSha: string; specHash: string; fileCount: number; sourceBytes: number; observedAt: string; admission: string; executionEnabled: false; paymentEnabled: false };

export default function RepositoryIntake() {
  const [repository, setRepository] = useState('https://github.com/karagozemin/REPRO');
  const [commit, setCommit] = useState('');
  const [selector, setSelector] = useState('fixtures/remote-node/behavior.node-test.mjs');
  const [result, setResult] = useState<Admission | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function inspect(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/repositories/admit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repository, commit, profile: 'node-builtin-test-v1', selector }) });
      const data = await response.json();
      if (!response.ok) { setError(`${data.code}: ${data.message}`); return; }
      setResult(data);
    } catch { setError('Repository inspection is unavailable. No result was substituted.'); }
    finally { setBusy(false); }
  }
  return <main className="shell inner"><div className="eyebrow">REPOSITORY INTAKE / READ ONLY</div><h1>Pin the<br/><em>revision.</em></h1><p className="intro">Inspect a public GitHub repository at a full commit SHA. REPRO checks the exact tree, size, lockfile and selected test before execution. This endpoint does not run code, quote a payable job or reserve funds.</p><form className="panel" onSubmit={inspect}><label>Public GitHub repository<input type="url" required value={repository} onChange={e => setRepository(e.target.value)} /></label><label>Full 40-character commit SHA<input required minLength={40} maxLength={40} pattern="[0-9a-f]{40}" placeholder="40 lowercase hexadecimal characters" value={commit} onChange={e => setCommit(e.target.value)} /></label><div className="form-grid"><label>Profile<input readOnly value="node-builtin-test-v1" /></label><label>Selected .node-test.mjs file<input required value={selector} onChange={e => setSelector(e.target.value)} /></label></div><button disabled={busy}>{busy ? 'Inspecting GitHub…' : 'Inspect pinned revision ↗'}</button></form>{error && <div className="notice" role="alert">{error}</div>}{result && <div className="panel result" role="status"><div className="panel-title"><span>READ-ONLY ADMISSION</span><span>{new Date(result.observedAt).toLocaleString()}</span></div><div className="metric"><span>Commit</span><strong>{result.commit}</strong></div><div className="metric"><span>Tree SHA</span><strong>{result.treeSha}</strong></div><div className="metric"><span>Spec hash</span><strong>{result.specHash}</strong></div><div className="metric"><span>Files / source bytes</span><strong>{result.fileCount} / {result.sourceBytes}</strong></div><p>Repository inspection passed. An operator-only E2B run of this REPRO-owned test file has a <a href="/receipts/verify">signed and HCS-anchored evidence example</a>. Public execution and payment remain disabled until durable job and security gates pass.</p></div>}</main>;
}
