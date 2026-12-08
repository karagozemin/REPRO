import pg from 'pg';
import { DomainError } from './index.ts';
import { databaseConfigState } from './database-config.ts';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const pageSize = 20;

export type JobSummary = {
  id: string; state: string; execution_verdict: string | null;
  delivery_status: string; payment_status: string; anchor_status: string; refund_status: string;
  created_at: Date; updated_at: Date; repository: string; commit_sha: string;
  profile_id: string; selector: string; network: string; asset: string; price_atomic: string;
};

function database(databaseUrl: string) {
  if (databaseConfigState(databaseUrl) !== 'HOSTED_CONFIGURED') throw new Error('Hosted job database unavailable.');
  return new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
}

function parseCursor(raw: string | null): [string, string] | null {
  if (!raw) return null;
  if (raw.length > 512 || !/^[A-Za-z0-9_-]+$/.test(raw)) throw new DomainError('INVALID_SPEC', 'Invalid job cursor.');
  try {
    const decoded = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as unknown;
    if (!Array.isArray(decoded) || decoded.length !== 2 || typeof decoded[0] !== 'string' ||
      typeof decoded[1] !== 'string' || !uuid.test(decoded[1]) ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(decoded[0]) ||
      !Number.isFinite(Date.parse(decoded[0]))) throw new Error('Malformed cursor.');
    return [decoded[0], decoded[1]];
  } catch { throw new DomainError('INVALID_SPEC', 'Invalid job cursor.'); }
}

const selected = `SELECT j.id,j.state,j.execution_verdict,j.delivery_status,j.payment_status,
  j.anchor_status,j.refund_status,j.created_at,j.updated_at,
  s.repository,s.commit_sha,s.profile_id,s.selector,q.network,q.asset,
  q.price_atomic::text AS price_atomic
  FROM jobs j JOIN quotes q ON q.id=j.quote_id JOIN job_specs s ON s.id=q.spec_id`;

export async function readJobPage(databaseUrl: string, rawCursor: string | null) {
  const cursor = parseCursor(rawCursor);
  const client = database(databaseUrl);
  await client.connect();
  try {
    const result = await client.query<JobSummary>(`${selected}
      ${cursor ? 'WHERE (j.created_at,j.id)<($1::timestamptz,$2::uuid)' : ''}
      ORDER BY j.created_at DESC,j.id DESC LIMIT ${pageSize + 1}`, cursor ?? []);
    const items = result.rows.slice(0, pageSize);
    const last = items.at(-1);
    return { source: 'HOSTED_POSTGRESQL', observedAt: new Date().toISOString(),
      items, nextCursor: result.rows.length > pageSize && last
        ? Buffer.from(JSON.stringify([last.created_at.toISOString(), last.id])).toString('base64url')
        : null };
  } finally { await client.end(); }
}

export async function readJobDetail(databaseUrl: string, id: string) {
  if (!uuid.test(id)) throw new DomainError('INVALID_SPEC', 'Invalid job ID.');
  const client = database(databaseUrl);
  await client.connect();
  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const summary = await client.query<JobSummary>(`${selected} WHERE j.id=$1`, [id]);
    if (!summary.rows[0]) { await client.query('COMMIT'); return null; }
    const events = await client.query<{ seq: string; event_type: string; lease_generation: string; created_at: Date }>(
      'SELECT seq::text,event_type,lease_generation::text,created_at FROM job_events WHERE job_id=$1 ORDER BY seq LIMIT 100', [id]);
    const transfers = await client.query<{ direction: string; classification: string; confirmation_state: string;
      network: string; asset: string; amount_atomic: string; tx_id: string | null; transfer_index: number | null;
      consensus_timestamp: string | null; mirror_url: string | null }>(`
      SELECT t.direction,t.classification,t.confirmation_state,t.network,t.asset,
        t.amount_atomic::text,t.tx_id,t.transfer_index,o.consensus_timestamp,o.mirror_url
      FROM payment_transfers t LEFT JOIN payment_chain_observations o ON o.transfer_id=t.id
      WHERE t.job_id=$1 ORDER BY t.observed_at NULLS LAST,t.id LIMIT 100`, [id]);
    const execution = await client.query<{ state: string; template_id: string; template_build_id: string;
      sandbox_id: string | null; result_digest: string | null; created_at: Date; updated_at: Date }>(`
      SELECT state,template_id,template_build_id,sandbox_id,result_digest,created_at,updated_at
      FROM execution_intents WHERE job_id=$1`, [id]);
    const receipts = await client.query<{ id: string; version: number; payload_hash: string;
      signer_key_id: string; created_at: Date }>(`
      SELECT id,version,payload_hash,signer_key_id,created_at FROM receipts WHERE job_id=$1
      ORDER BY version LIMIT 100`, [id]);
    await client.query('COMMIT');
    return { source: 'HOSTED_POSTGRESQL', observedAt: new Date().toISOString(),
      job: summary.rows[0], events: events.rows, transfers: transfers.rows,
      execution: execution.rows[0] ?? null, receipts: receipts.rows };
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { await client.end(); }
}
