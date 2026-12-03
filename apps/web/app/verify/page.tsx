'use client';
import { useEffect, useState } from 'react';

type Capability = { fixtureDigest: string; profile: string; selectors: string[] };
type Quote = { spec: { specHash: string }; expiresAt: string; estimate: { estimatedCostUnits: string; minimumPriceUnits: string; projectedMarginUnits: string }; payable: false };
export default function Verify() {
  const [cap, setCap] = useState<Capability | null>(null);
  const [selector, setSelector] = useState('passes');
  const [budget, setBudget] = useState('100');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch('/api/fixture/capabilities').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(setCap).catch(() => setMessage('Fixture API unavailable. No data substituted.')); }, []);
  async function requestQuote() {
    if (!cap) return;
    setBusy(true); setMessage(''); setQuote(null);
    try {
      const response = await fetch('/api/fixture/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fixtureId: 'repro/arithmetic', fixtureDigest: cap.fixtureDigest, profile: cap.profile, selector, maxBudgetUnits: budget }) });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      setQuote(data);
    } catch { setMessage('API unavailable. No quote created.'); } finally { setBusy(false); }
  }
  async function run() {
    if (!quote) return;
    setBusy(true);
    try {
      const response = await fetch('/api/fixture/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fixtureId: 'repro/arithmetic', fixtureDigest: cap?.fixtureDigest, profile: cap?.profile, selector, maxBudgetUnits: budget }) });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message ?? 'Run failed.'}`); return; }
      sessionStorage.setItem(`repro:fixture:${data.receipt.payload.receiptId}`, JSON.stringify(data.receipt));
      window.location.href = `/receipts/${data.receipt.payload.receiptId}`;
    } catch { setMessage('API unavailable. No run completed.'); } finally { setBusy(false); }
  }
  return <main className="shell inner"><div className="eyebrow">01 / VERIFY · OWNED FIXTURE</div><h1>Make a claim.<br/><em>Test it.</em></h1><p className="intro">This public developer slice executes fixed REPRO-owned arithmetic assertions. Units below are illustrative fixture pricing units, not tokens, payments, revenue, or a payable offer.</p><div className="panel"><div className="panel-title"><span>VERIFICATION SPECIFICATION</span><span>PAYMENTS DISABLED</span></div><label>Fixture ID<input readOnly value="repro/arithmetic"/></label><label>Immutable fixture digest<input readOnly value={cap?.fixtureDigest ?? 'Loading from API…'}/></label><div className="form-grid"><label>Profile<input readOnly value={cap?.profile ?? 'Loading…'}/></label><label>Assertion<select value={selector} onChange={e => setSelector(e.target.value)}><option value="passes">Expected pass: 2 + 2 = 4</option><option value="fails">Expected fail: 2 + 2 = 5</option></select></label></div><label>Maximum fixture units<input type="number" min="0" step="1" value={budget} onChange={e => setBudget(e.target.value)}/></label><button disabled={!cap || busy} onClick={requestQuote}>Calculate estimate <span>↗</span></button></div>{message && <div role="status" className="notice">{message}</div>}{quote && <div className="panel result" role="status"><div className="panel-title"><span>ESTIMATE / {quote.spec.specHash.slice(7,19)}</span><span>EXPIRES {new Date(quote.expiresAt).toLocaleTimeString()}</span></div><div className="metric"><span>Estimated cost</span><strong>{quote.estimate.estimatedCostUnits} units</strong></div><div className="metric"><span>Minimum price</span><strong>{quote.estimate.minimumPriceUnits} units</strong></div><div className="metric"><span>Projected contribution</span><strong>{quote.estimate.projectedMarginUnits} units</strong></div><p>Fixture run is free. This estimate cannot be purchased and is excluded from financial reporting.</p><button disabled={busy} onClick={run}>Run owned fixture <span>↗</span></button></div>}</main>;
}
