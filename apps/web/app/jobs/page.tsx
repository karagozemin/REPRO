'use client';

import { useState, type FormEvent } from 'react';

type Job = {
  id: string; state: string; execution_verdict: string | null;
  delivery_status: string; payment_status: string; anchor_status: string; refund_status: string;
  created_at: string; updated_at: string; repository: string; commit_sha: string;
  profile_id: string; selector: string; network: string; asset: string; price_atomic: string;
};
type Page = { source: string; observedAt: string; items: Job[]; nextCursor: string | null };
type Detail = { job: Job; events: Array<{ seq: string; event_type: string; lease_generation: string; created_at: string }>;
  transfers: Array<{ direction: string; classification: string; confirmation_state: string;
    network: string; asset: string; amount_atomic: string; tx_id: string | null;
    transfer_index: number | null; consensus_timestamp: string | null; mirror_url: string | null }>;
  execution: { state: string; template_id: string; template_build_id: string; sandbox_id: string | null;
    result_digest: string | null } | null;
  receipts: Array<{ id: string; version: number; payload_hash: string; signer_key_id: string }> };

export default function JobsPage() {
  const [token, setToken] = useState('');
  const [page, setPage] = useState<Page | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  async function load(cursor: string | null) {
    setLoading(true); setMessage('');
    if (!cursor) { setPage(null); setDetail(null); }
    try {
      const url = cursor ? `/api/jobs?cursor=${encodeURIComponent(cursor)}` : '/api/jobs';
      const response = await fetch(url, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      const next = data as Page;
      setPage(current => cursor && current ? { ...next, items: [...current.items, ...next.items] } : next);
    } catch { setMessage('Hosted job records are unavailable. No cached jobs substituted.'); }
    finally { setLoading(false); }
  }

  async function inspect(id: string) {
    setDetailLoading(true); setDetail(null); setMessage('');
    try {
      const response = await fetch(`/api/jobs/${id}`, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      setDetail(data as Detail);
    } catch { setMessage('Job detail is unavailable. No evidence substituted.'); }
    finally { setDetailLoading(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void load(null); }

  return <main className="shell inner"><div className="eyebrow">JOBS / HOSTED RECORDS</div>
    <h1>Follow the<br/><em>evidence.</em></h1>
    <p className="intro">This operator view reads actual durable job rows and their recorded transitions. A paid job appears only after it exists in PostgreSQL; an empty list is an empty list, not a simulated pipeline.</p>
    <form className="panel" onSubmit={submit}><div className="panel-title"><span>OPERATOR ACCESS</span><span>READ ONLY · NO CLIENT STORAGE</span></div>
      <label htmlFor="jobs-token">Operator token</label><input id="jobs-token" type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} />
      <button type="submit" disabled={!token || loading}>{loading ? 'Reading hosted jobs…' : 'Read job records ↗'}</button>
      <p>The token stays in this browser session. Public signed receipts remain available without it.</p>
    </form>
    {message && <div className="notice" role="status">{message}</div>}
    {page && <section aria-label="Recorded jobs"><div className="panel-title"><span>RECORDED JOBS / {page.items.length} SHOWN</span><span>OBSERVED {new Date(page.observedAt).toLocaleString()}</span></div>
      {page.items.length === 0 ? <div className="panel" role="status"><strong>No job rows recorded.</strong><p>No customer payment or completed paid verification is implied by an empty database.</p></div> :
        <div className="job-list">{page.items.map(job => <button className="job-card" key={job.id} type="button" onClick={() => void inspect(job.id)} aria-label={`Inspect job ${job.id}`}>
          <span className="job-card-top"><span>{job.state} / PAYMENT {job.payment_status}</span><span>{new Date(job.created_at).toLocaleString()}</span></span>
          <strong>{job.repository.split('/').slice(-2).join('/')} <span>↗</span></strong>
          <span className="job-card-bottom">{job.id} · {job.commit_sha.slice(0, 12)} · {job.execution_verdict ?? 'NO VERDICT'}</span>
        </button>)}</div>}
      {page.nextCursor && <button type="button" disabled={loading} onClick={() => void load(page.nextCursor)}>{loading ? 'Reading…' : 'Load more jobs ↓'}</button>}
    </section>}
    {detailLoading && <div className="notice" role="status">Reading recorded job evidence…</div>}
    {detail && <section className="panel job-detail" aria-label="Job detail"><div className="panel-title"><span>JOB / {detail.job.id}</span><span>{detail.job.state}</span></div>
      <div className="metric"><span>Repository / revision</span><strong>{detail.job.repository}<br/>{detail.job.commit_sha}</strong></div>
      <div className="metric"><span>Profile / selector</span><strong>{detail.job.profile_id}<br/>{detail.job.selector}</strong></div>
      <div className="metric"><span>Quoted price</span><strong>{detail.job.price_atomic} atomic units<br/>{detail.job.network} / {detail.job.asset}</strong></div>
      <div className="metric"><span>Execution verdict</span><strong>{detail.job.execution_verdict ?? 'NOT_RECORDED'}</strong></div>
      <div className="metric"><span>Delivery / payment / anchor / refund</span><strong>{detail.job.delivery_status} / {detail.job.payment_status}<br/>{detail.job.anchor_status} / {detail.job.refund_status}</strong></div>
      <h2>Recorded transitions</h2>{detail.events.length ? <ol className="job-events">{detail.events.map(event => <li key={event.seq}><span>{event.event_type} · LEASE {event.lease_generation}</span><time>{new Date(event.created_at).toLocaleString()}</time></li>)}</ol> : <p>No job events recorded.</p>}
      <h2>Payment evidence</h2>{detail.transfers.length ? detail.transfers.map((transfer, index) => <div className="metric" key={`${transfer.tx_id}:${index}`}><span>{transfer.classification} / {transfer.confirmation_state}<br/>{transfer.direction} · {transfer.network} / {transfer.asset}</span><strong>{transfer.amount_atomic} atomic units<br/>{transfer.consensus_timestamp ? `MIRROR OBSERVED ${transfer.consensus_timestamp}` : 'NO CHAIN OBSERVATION'}{transfer.mirror_url && <><br/><a href={transfer.mirror_url} target="_blank" rel="noreferrer">Inspect transaction ↗</a></>}</strong></div>) : <p>No payment transfers recorded for this job.</p>}
      <h2>Execution and receipts</h2><p>{detail.execution ? `Execution intent ${detail.execution.state}; template build ${detail.execution.template_build_id}; sandbox ${detail.execution.sandbox_id ?? 'not created'}.` : 'No execution intent recorded.'}</p>
      {detail.receipts.length ? detail.receipts.map(receipt => <p key={receipt.id}>Receipt {receipt.id}, version {receipt.version}, digest {receipt.payload_hash}, signer {receipt.signer_key_id}.</p>) : <p>No signed receipt row recorded.</p>}
    </section>}
    <div className="notice">Database records are operational state. A payment flag or mirror observation alone does not prove an unrelated customer, delivery, profitability, or independent verification.</div>
  </main>;
}
