'use client';
import { useState } from 'react';
type Resolution = { name: string; chainId: number; resolver: string; observedAt: string; records: Record<string, string | null>; serviceIdentityValidated: false; procurementEligible: false };
export default function Agents() {
  const [name, setName] = useState('');
  const [resolution, setResolution] = useState<Resolution | null>(null);
  const [message, setMessage] = useState('');
  async function lookup() {
    setResolution(null); setMessage('');
    try {
      const response = await fetch(`/api/agents/${encodeURIComponent(name.trim())}`);
      const result = await response.json();
      if (!response.ok) { setMessage(`${result.code}: ${result.message}`); return; }
      setResolution(result);
    } catch { setMessage('ENS lookup unavailable. No record substituted.'); }
  }
  return <main className="shell inner"><div className="eyebrow">IDENTITY / LIVE ENS READ</div><h1>Resolve<br/><em>the agent.</em></h1><p className="intro">Read actual ENS agent records through the configured ENSv2-ready resolver. A record alone does not validate the service signer or authorize payment.</p><div className="panel"><label>Agent name<input value={name} onChange={e => setName(e.target.value)} placeholder="verifier.your-registered-name.eth"/></label><button onClick={lookup} disabled={!name.trim()}>Resolve records ↗</button></div>{message && <div className="notice" role="status">{message}</div>}{resolution && <div className="panel result" role="status"><div className="panel-title"><span>ON-CHAIN RESOLUTION</span><span>CHAIN {resolution.chainId}</span></div><dl><dt>Name</dt><dd>{resolution.name}</dd><dt>Resolver</dt><dd>{resolution.resolver}</dd><dt>Observed</dt><dd>{resolution.observedAt}</dd>{Object.entries(resolution.records).map(([key, value]) => <div key={key} style={{display:'contents'}}><dt>{key}</dt><dd>{value ?? 'ABSENT'}</dd></div>)}<dt>Service identity</dt><dd>NOT VALIDATED</dd><dt>Procurement</dt><dd>DISABLED</dd></dl></div>}</main>;
}
