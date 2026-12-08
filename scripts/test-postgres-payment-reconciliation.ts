import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.js';
import { reconcileHbarTransfer } from '../packages/core/src/payment-reconciliation.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED' ||
    !process.env.HEDERA_AGENT_ACCOUNT_ID || !process.env.HEDERA_MIRROR_NODE_URL)
    throw new Error('Hosted DB and public Hedera configuration are required.');
  const schema = `repro_chain_test_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 8000, statement_timeout: 12000, max: 2 });
  const client = await pool.connect();
  let created = false;
  try {
    await client.query(`CREATE SCHEMA ${schema}`);
    created = true;
    await client.query(`CREATE TABLE ${schema}.quotes (id uuid PRIMARY KEY,network text,asset text,
      price_atomic numeric,pay_to text)`);
    await client.query(`CREATE TABLE ${schema}.jobs (id uuid PRIMARY KEY,quote_id uuid)`);
    await client.query(`CREATE TABLE ${schema}.payment_transfers (id uuid PRIMARY KEY,job_id uuid,
      operation_id text,direction text,classification text,network text,asset text,
      amount_atomic numeric,tx_id text,transfer_index integer,confirmation_state text,
      payer text,payee text,observed_at timestamptz)`);
    await client.query(`CREATE TABLE ${schema}.payment_chain_observations (
      transfer_id uuid PRIMARY KEY,network text,asset text,tx_id text,transfer_index integer,
      consensus_timestamp text,amount_atomic numeric,payer text,payee text,mirror_url text)`);
    await client.query(`SET search_path TO ${schema},public`);
    const fundingId = randomUUID();
    const topicId = randomUUID();
    await client.query(`INSERT INTO payment_transfers VALUES
      ($1,NULL,'REAL_FUNDING_ROLLBACK_TEST','IN','TESTNET_FUNDING','hedera:testnet','0.0.0',
      100000000000,'0.0.2-1796570884-315623817',1,'PENDING','0.0.2',$2,NULL)`,
    [fundingId, process.env.HEDERA_AGENT_ACCOUNT_ID]);
    const funding = await reconcileHbarTransfer(client, fundingId, process.env.HEDERA_MIRROR_NODE_URL);
    if (funding.state !== 'CONFIRMED') throw new Error('Real testnet funding did not reconcile.');
    const repeated = await reconcileHbarTransfer(client, fundingId, process.env.HEDERA_MIRROR_NODE_URL);
    if (repeated.state !== 'CONFIRMED') throw new Error('Exact reconciliation replay did not succeed.');
    const stored = await client.query<{ confirmation_state: string; count: string }>(`
      SELECT t.confirmation_state,(SELECT count(*)::text FROM payment_chain_observations
      WHERE transfer_id=$1) AS count FROM payment_transfers t WHERE t.id=$1`, [fundingId]);
    if (stored.rows[0]?.confirmation_state !== 'CONFIRMED' || stored.rows[0]?.count !== '1')
      throw new Error('Funding observation was not stored once.');
    await client.query(`INSERT INTO payment_transfers VALUES
      ($1,NULL,'HCS_NEGATIVE_ROLLBACK_TEST','IN','TESTNET_FUNDING','hedera:testnet','0.0.0',
      100000000000,'0.0.11764517-1796574225-178989752',1,'PENDING','0.0.2',$2,NULL)`,
    [topicId, process.env.HEDERA_AGENT_ACCOUNT_ID]);
    const rejected = await reconcileHbarTransfer(client, topicId, process.env.HEDERA_MIRROR_NODE_URL);
    if (rejected.state !== 'INVALID') throw new Error('HCS creation was accepted as payment.');
    const untouched = await client.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM payment_chain_observations WHERE transfer_id=$1', [topicId]);
    if (untouched.rows[0]?.count !== '0') throw new Error('Rejected transaction acquired an observation.');
    process.stdout.write('CHAIN_RECONCILIATION: REAL TESTNET FUNDING CONFIRMED ONCE IN TEMP SCHEMA; HCS NONPAYMENT DENIED; NO PRODUCTION PAYMENT ROWS\n');
  } finally {
    await client.query('SET search_path TO public').catch(() => {});
    if (created) await client.query(`DROP SCHEMA ${schema} CASCADE`);
    client.release();
    await pool.end();
  }
}
void main().catch(() => { process.stderr.write('Hosted chain reconciliation test failed; no credentials were logged.\n'); process.exitCode = 1; });
