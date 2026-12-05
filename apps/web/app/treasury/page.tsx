'use client';
import { useState } from 'react';

type State = {
  observedAt: string; source: string; reconciliation: string; moneyUnitPolicy: string;
  jobs: Array<{ state: string; count: string }>;
  transfers: Array<{ network: string; asset: string; classification: string; confirmation_state: string; count: string; amount_atomic: string }>;
  reservations: Array<{ network: string; asset: string; status: string; count: string; amount_atomic: string }>;
  journal: { finalized: string; pending: string }; outbox: { pending: string };
};

export default function TreasuryPage() {
  const [token, setToken] = useState('');
  const [state, setState] = useState<State | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true); setMessage(''); setState(null);
    try {
      const response = await fetch('/api/treasury/summary', { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      setState(data);
    } catch { setMessage('Treasury records are unavailable. No values substituted.'); }
    finally { setBusy(false); }
  }
  return <main className="shell inner"><div className="eyebrow">TREASURY / OPERATOR ACCESS</div><h1>Account for<br/><em>every unit.</em></h1><p className="intro">This view reads durable job, payment, reservation and journal rows from hosted PostgreSQL. It does not infer revenue from a wallet balance or turn testnet activity into dollar income.</p>
    <div className="panel"><div className="panel-title"><span>ACCESS CONTROL</span><span>NO CLIENT STORAGE</span></div><label>Operator token<input type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} /></label><button disabled={!token || busy} onClick={load}>{busy ? 'Reading hosted records…' : 'Read treasury state ↗'}</button><p>The token stays in this browser session. Public receipt evidence remains available without an operator token.</p></div>
    {message && <div className="notice" role="status">{message}</div>}
    {state && <><div className="panel result" role="status"><div className="panel-title"><span>HOSTED RECORDS</span><span>{new Date(state.observedAt).toLocaleString()}</span></div><div className="metric"><span>Source</span><strong>{state.source}</strong></div><div className="metric"><span>Chain reconciliation</span><strong>{state.reconciliation}</strong></div><div className="metric"><span>Finalized journal batches</span><strong>{state.journal.finalized}</strong></div><div className="metric"><span>Pending journal batches</span><strong>{state.journal.pending}</strong></div><div className="metric"><span>Pending outbox events</span><strong>{state.outbox.pending}</strong></div></div>
      <div className="panel"><div className="panel-title"><span>JOBS</span><span>DATABASE COUNTS</span></div>{state.jobs.length ? state.jobs.map(row => <div className="metric" key={row.state}><span>{row.state}</span><strong>{row.count}</strong></div>) : <p>No job rows are recorded.</p>}</div>
      <div className="panel"><div className="panel-title"><span>PAYMENT TRANSFERS</span><span>ATOMIC UNITS / NEVER MIX ASSETS</span></div>{state.transfers.length ? state.transfers.map(row => <div className="metric" key={`${row.network}:${row.asset}:${row.classification}:${row.confirmation_state}`}><span>{row.classification} · {row.confirmation_state}<br/>{row.network} / {row.asset}</span><strong>{row.amount_atomic} / {row.count} records</strong></div>) : <p>No payment transfer rows are recorded. Revenue remains unverified.</p>}</div>
      <div className="panel"><div className="panel-title"><span>RESERVATIONS</span><span>ATOMIC UNITS / NEVER MIX ASSETS</span></div>{state.reservations.length ? state.reservations.map(row => <div className="metric" key={`${row.network}:${row.asset}:${row.status}`}><span>{row.status} · {row.network} / {row.asset}</span><strong>{row.amount_atomic} / {row.count} records</strong></div>) : <p>No reservation rows are recorded.</p>}</div>
      <div className="notice">These database aggregates are operational records, not reconciled financial statements. Confirmed chain transfers, actual compute cost, refunds and realized margin still require an end-to-end paid job and reconciliation.</div>
    </>}
  </main>;
}
