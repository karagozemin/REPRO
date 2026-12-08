import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.ts';
import { claimJobInTransaction, renewJobLeaseInTransaction } from '../packages/core/src/job-leases.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database required.');
  const schema = `repro_lease_test_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 3 });
  const setup = await pool.connect();
  let first: pg.PoolClient | undefined;
  let second: pg.PoolClient | undefined;
  let schemaCreated = false;
  try {
    await setup.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    await setup.query(`CREATE TABLE ${schema}.quotes (id uuid PRIMARY KEY, network text, asset text, price_atomic numeric, pay_to text)`);
    await setup.query(`CREATE TABLE ${schema}.jobs (id uuid PRIMARY KEY, quote_id uuid, state text, lease_owner text,
      lease_until timestamptz, lease_generation bigint NOT NULL DEFAULT 0, updated_at timestamptz DEFAULT now(),
      created_at timestamptz DEFAULT now(), payment_status text)`);
    await setup.query(`CREATE TABLE ${schema}.payment_transfers (job_id uuid, direction text, classification text,
      confirmation_state text, network text, asset text, amount_atomic numeric, payee text, payer text,
      tx_id text, transfer_index integer, id uuid)`);
    await setup.query(`CREATE TABLE ${schema}.payment_chain_observations (transfer_id uuid, network text,
      asset text, tx_id text, transfer_index integer, amount_atomic numeric, payer text, payee text)`);
    await setup.query(`CREATE TABLE ${schema}.job_events (job_id uuid, seq bigint, event_type text, lease_generation bigint)`);
    await setup.query(`CREATE TABLE ${schema}.outbox_events (id uuid, aggregate_id uuid, event_type text, payload jsonb)`);
    const quoteId = randomUUID();
    const jobId = randomUUID();
    await setup.query(`INSERT INTO ${schema}.quotes VALUES ($1,'hedera:testnet','0.0.0',1,'0.0.98765')`, [quoteId]);
    await setup.query(`INSERT INTO ${schema}.jobs(id,quote_id,state,payment_status) VALUES ($1,$2,'QUEUED','CONFIRMED')`, [jobId, quoteId]);
    const transferId = randomUUID();
    const syntheticTx = '0.0.333-1796574225-987654321';
    await setup.query(`INSERT INTO ${schema}.payment_transfers VALUES ($1,'IN','CUSTOMER_RECEIPT','CONFIRMED',
      'hedera:testnet','0.0.0',1,'0.0.98765','0.0.333',$2,0,$3)`, [jobId, syntheticTx, transferId]);
    await setup.query(`INSERT INTO ${schema}.payment_chain_observations VALUES
      ($1,'hedera:testnet','0.0.0',$2,0,1,'0.0.333','0.0.98765')`, [transferId, syntheticTx]);

    first = await pool.connect();
    second = await pool.connect();
    await first.query(`SET search_path TO ${schema},public`);
    await second.query(`SET search_path TO ${schema},public`);
    await first.query('BEGIN');
    const initial = await claimJobInTransaction(first, 'worker-a', 30);
    if (initial?.id !== jobId || initial.leaseGeneration !== '1') throw new Error('First claimant did not acquire the job.');
    await second.query('BEGIN');
    if (await claimJobInTransaction(second, 'worker-b', 30)) throw new Error('Concurrent claimant acquired a locked job.');
    await second.query('COMMIT');
    await first.query('COMMIT');

    await second.query('BEGIN');
    if (await claimJobInTransaction(second, 'worker-b', 30)) throw new Error('Restart claimed an active lease.');
    await second.query('COMMIT');
    await setup.query(`UPDATE ${schema}.jobs SET lease_until=now()-interval '1 second' WHERE id=$1`, [jobId]);
    await second.query('BEGIN');
    const recovered = await claimJobInTransaction(second, 'worker-b', 30);
    if (!recovered?.recovered || recovered.leaseGeneration !== '2') throw new Error('Expired lease was not recovered.');
    await second.query('COMMIT');
    if (await renewJobLeaseInTransaction(first, jobId, 'worker-a', '1', 30)) throw new Error('Stale worker renewed after recovery.');
    const events = await setup.query<{ count: string }>(`SELECT count(*)::text AS count FROM ${schema}.job_events WHERE job_id=$1`, [jobId]);
    if (events.rows[0]?.count !== '2') throw new Error('Concurrent lease history is incomplete.');
    process.stdout.write('CONCURRENT_LEASE: SECOND CLAIM SKIPPED, ACTIVE RESTART DENIED, EXPIRED LEASE RECOVERED, STALE WORKER FENCED\n');
  } finally {
    for (const client of [first, second]) {
      if (client) { await client.query('ROLLBACK').catch(() => {}); client.release(); }
    }
    if (schemaCreated) await setup.query(`DROP SCHEMA ${schema} CASCADE`);
    setup.release();
    await pool.end();
  }
}
void main().catch(() => { process.stderr.write('Hosted concurrent lease test failed; connection details were not logged.\n'); process.exitCode = 1; });
