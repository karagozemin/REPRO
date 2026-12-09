'use client';

import { useState, type FormEvent } from 'react';

type Rules = { paused: boolean; network: 'hedera:testnet'; asset: '0.0.0';
  allowedRecipients: string[]; perJobCapAtomic: string; dailyCapAtomic: string;
  reserveFloorAtomic: string; approvalThresholdAtomic: string };
type Policy = { version: string; rules: Rules; actor: string; createdAt: string };
const blank: Rules = { paused: true, network: 'hedera:testnet', asset: '0.0.0',
  allowedRecipients: [], perJobCapAtomic: '', dailyCapAtomic: '',
  reserveFloorAtomic: '0', approvalThresholdAtomic: '0' };

export default function PoliciesPage() {
  const [token, setToken] = useState('');
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<Rules>(blank);
  const [recipients, setRecipients] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  function show(value: Policy | null) {
    setPolicy(value); setLoaded(true);
    if (value) { setDraft(value.rules); setRecipients(value.rules.allowedRecipients.join('\n')); }
  }
  async function load() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/policies', { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      show(data.policy as Policy | null);
    } catch { setMessage('Hosted policy records are unavailable. No default policy substituted.'); }
    finally { setBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage('');
    const rules = { ...draft, allowedRecipients: recipients.split(/[\s,]+/).map(value => value.trim()).filter(Boolean) };
    try {
      const response = await fetch('/api/policies', { method: 'PUT', cache: 'no-store',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ expectedVersion: policy?.version ?? null, rules }) });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      show(data.policy as Policy); setMessage(`Policy version ${data.policy.version} recorded. No spending service is enabled by this change.`);
    } catch { setMessage('Policy change was not confirmed. Reload before retrying.'); }
    finally { setBusy(false); }
  }
  async function pause() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/policies/pause', { method: 'POST', cache: 'no-store',
        headers: { authorization: `Bearer ${token}` } });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      show(data.policy as Policy); setMessage(`Policy version ${data.policy.version} is paused.`);
    } catch { setMessage('Pause was not confirmed. Reload before retrying.'); }
    finally { setBusy(false); }
  }
  function field(key: keyof Pick<Rules,'perJobCapAtomic'|'dailyCapAtomic'|'reserveFloorAtomic'|'approvalThresholdAtomic'>, label: string) {
    return <label key={key}>{label}<input inputMode="numeric" pattern="[0-9]+" required value={draft[key]}
      onChange={event => setDraft(current => ({ ...current, [key]: event.target.value }))} /></label>;
  }
  return <main className="shell inner"><div className="eyebrow">POLICY / OPERATOR CONTROL</div>
    <h1>Bound every<br/><em>decision.</em></h1>
    <p className="intro">Policy revisions are stored as an append-only hosted record. They define potential Hedera testnet spending limits; no independent signing service or paid workflow is enabled yet.</p>
    <div className="panel"><div className="panel-title"><span>ACCESS CONTROL</span><span>NO CLIENT STORAGE</span></div>
      <label>Operator token<input type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} /></label>
      <button type="button" disabled={!token || busy} onClick={() => void load()}>{busy ? 'Reading…' : 'Read current policy ↗'}</button>
    </div>
    {message && <div className="notice" role="status">{message}</div>}
    {loaded && <><div className="panel" role="status"><div className="panel-title"><span>CURRENT VERSION</span><span>{policy ? `#${policy.version}` : 'NONE'}</span></div>
      {policy ? <><div className="metric"><span>Spending</span><strong>{policy.rules.paused ? 'PAUSED' : 'POLICY ACTIVE / SIGNER NOT CONNECTED'}</strong></div>
        <div className="metric"><span>Network / asset</span><strong>{policy.rules.network} / {policy.rules.asset}</strong></div>
        <div className="metric"><span>Per job / daily cap</span><strong>{policy.rules.perJobCapAtomic} / {policy.rules.dailyCapAtomic} atomic units</strong></div>
        <div className="metric"><span>Reserve floor / approval threshold</span><strong>{policy.rules.reserveFloorAtomic} / {policy.rules.approvalThresholdAtomic} atomic units</strong></div>
        <p>Recorded {new Date(policy.createdAt).toLocaleString()} by {policy.actor}. {policy.rules.allowedRecipients.length} allowed recipient(s).</p>
        <button type="button" disabled={busy || policy.rules.paused} onClick={() => void pause()}>Pause new spending policy ↗</button>
      </> : <p>No policy version is recorded. Spending has no configured policy and remains disabled.</p>}</div>
      <form className="panel" onSubmit={event => void save(event)}><div className="panel-title"><span>{policy ? 'NEW POLICY REVISION' : 'INITIAL POLICY'}</span><span>HEDERA TESTNET / NATIVE HBAR</span></div>
        <label className="policy-check"><input type="checkbox" checked={draft.paused} onChange={event => setDraft(current => ({ ...current, paused: event.target.checked }))} /> Pause spending</label>
        <label>Allowed Hedera recipients, one per line<textarea rows={4} value={recipients} onChange={event => setRecipients(event.target.value)} placeholder="0.0.12345" /></label>
        <div className="form-grid">{field('perJobCapAtomic','Per job cap · tinybar')}{field('dailyCapAtomic','Daily cap · tinybar')}{field('reserveFloorAtomic','Reserve floor · tinybar')}{field('approvalThresholdAtomic','Approval threshold · tinybar')}</div>
        <button type="submit" disabled={busy || !token}>{busy ? 'Recording…' : 'Record new policy version ↗'}</button>
        <p>Amounts are exact atomic units. Saving requires the version currently shown above; concurrent changes are rejected. A new version does not authorize any wallet action by itself.</p>
      </form></>}
    <div className="notice">Actual spend enforcement still requires a separate signer, live balance and reservation checks, recipient validation, and recorded approvals. No policy row or demo value is manufactured for this page.</div>
  </main>;
}
