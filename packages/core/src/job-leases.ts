import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { DomainError } from './index.js';

export type ClaimedJob = { id: string; recovered: boolean; leaseGeneration: string; leaseUntil: string };

export async function claimJob(pool: pg.Pool, workerId: string, leaseSeconds: number): Promise<ClaimedJob | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const claimed = await claimJobInTransaction(client, workerId, leaseSeconds);
    await client.query('COMMIT');
    return claimed;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

// Caller owns BEGIN/COMMIT. The job row lock, lease, event and outbox must commit together.
export async function claimJobInTransaction(client: pg.PoolClient, workerId: string, leaseSeconds: number): Promise<ClaimedJob | null> {
  if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(workerId) || !Number.isInteger(leaseSeconds) || leaseSeconds < 1 || leaseSeconds > 90) throw new DomainError('INVALID_SPEC', 'Invalid worker lease request.');
  const selected = await client.query<{ id: string; state: string }>(
    `SELECT j.id,j.state FROM jobs j JOIN quotes q ON q.id=j.quote_id
      WHERE ((j.state='QUEUED' AND j.lease_owner IS NULL)
        OR (j.state='RUNNING' AND j.lease_until < now()))
        AND j.payment_status='CONFIRMED'
        AND EXISTS (
          SELECT 1 FROM payment_transfers t WHERE t.job_id=j.id
            AND t.direction='IN' AND t.classification='CUSTOMER_RECEIPT'
            AND t.confirmation_state='CONFIRMED'
            AND t.network=q.network AND t.asset=q.asset
            AND t.amount_atomic=q.price_atomic AND t.payee=q.pay_to
            AND t.payer IS NOT NULL AND t.payer<>'' AND t.payer<>t.payee
            AND t.tx_id IS NOT NULL AND t.tx_id<>''
            AND t.transfer_index IS NOT NULL AND t.transfer_index>=0
            AND EXISTS (SELECT 1 FROM payment_chain_observations o WHERE o.transfer_id=t.id
              AND o.network=t.network AND o.asset=t.asset AND o.tx_id=t.tx_id
              AND o.transfer_index=t.transfer_index AND o.amount_atomic=t.amount_atomic
              AND o.payer=t.payer AND o.payee=t.payee)
        )
      ORDER BY j.created_at,j.id FOR UPDATE OF j SKIP LOCKED LIMIT 1`,
  );
  const row = selected.rows[0];
  if (!row) return null;
  const claimed = await client.query<{ id: string; lease_generation: string; lease_until: Date }>(
    `UPDATE jobs SET state='RUNNING',lease_owner=$2,lease_until=now()+($3 * interval '1 second'),
      lease_generation=lease_generation+1,updated_at=now() WHERE id=$1
      RETURNING id,lease_generation,lease_until`,
    [row.id, workerId, leaseSeconds],
  );
  const current = claimed.rows[0]!;
  const event = row.state === 'QUEUED' ? 'RUN_STARTED' : 'LEASE_RECOVERED';
  await client.query(
    `INSERT INTO job_events(job_id,seq,event_type,lease_generation)
      SELECT $1,coalesce(max(seq),0)+1,$2,$3 FROM job_events WHERE job_id=$1`,
    [row.id, event, current.lease_generation],
  );
  await client.query('INSERT INTO outbox_events(id,aggregate_id,event_type,payload) VALUES($1,$2,$3,$4)',
    [randomUUID(), row.id, event, { leaseGeneration: current.lease_generation }]);
  return { id: row.id, recovered: row.state === 'RUNNING', leaseGeneration: current.lease_generation, leaseUntil: current.lease_until.toISOString() };
}

export async function renewJobLeaseInTransaction(client: pg.PoolClient, id: string, workerId: string, generation: string, leaseSeconds: number): Promise<boolean> {
  if (!/^[A-Za-z0-9_.:-]{1,80}$/.test(workerId) || !/^[1-9][0-9]*$/.test(generation) || !Number.isInteger(leaseSeconds) || leaseSeconds < 1 || leaseSeconds > 90) throw new DomainError('INVALID_SPEC', 'Invalid worker lease renewal.');
  const renewed = await client.query(`UPDATE jobs SET lease_until=now()+($4 * interval '1 second'),updated_at=now()
    WHERE id=$1 AND lease_owner=$2 AND lease_generation=$3 AND lease_until>now() AND state='RUNNING' RETURNING id`,
    [id, workerId, generation, leaseSeconds]);
  return renewed.rowCount === 1;
}

export async function renewJobLease(pool: pg.Pool, id: string, workerId: string, generation: string, leaseSeconds: number): Promise<boolean> {
  const client = await pool.connect();
  try { return await renewJobLeaseInTransaction(client, id, workerId, generation, leaseSeconds); }
  finally { client.release(); }
}
