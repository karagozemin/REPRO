import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.js';
import { claimJobInTransaction, renewJobLeaseInTransaction } from '../packages/core/src/job-leases.js';
import { beginSandboxCommandInTransaction, completeSandboxCommandInTransaction, recordSandboxCreatedInTransaction, reserveExecutionIntentInTransaction } from '../packages/core/src/execution-intents.js';
import { DomainError } from '../packages/core/src/index.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database URL required.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 1 });
  const client = await pool.connect();
  await client.query('BEGIN');
  try {
    const jobId = randomUUID(); const specId = randomUUID(); const quoteId = randomUUID();
    const policy = await client.query<{ version: string }>(`INSERT INTO policy_versions(rules,actor) VALUES('{}'::jsonb,'ROLLBACK_TEST') RETURNING version`);
    await client.query(`INSERT INTO job_specs(id,repository,commit_sha,runtime_image_digest,profile_id,selector,normalized_parameters,spec_hash)
      VALUES($1,$2,$3,$4,$5,$6,'{}'::jsonb,$7)`,
      [specId, 'https://github.com/karagozemin/REPRO', 'a'.repeat(40), `sha256:${'b'.repeat(64)}`, 'node-builtin-test-v1', 'fixtures/remote-node/behavior.node-test.mjs', `sha256:${randomUUID().replaceAll('-', '').padEnd(64, '0')}`]);
    // Synthetic lease fixture. The signed-quote path is exercised separately.
    await client.query(`INSERT INTO quotes(id,spec_id,policy_version,network,asset,price_atomic,estimated_cost_atomic,max_spend_atomic,expires_at,signed_payload,signature,
      provider_name,provider_quote_id,provider_quote_hash,payload_hash,signer_public_key,pay_to,provider_pay_to,issued_at,refund_policy)
      VALUES($1,$2,$3,'hedera:testnet','0.0.0',1,0,0,now()+interval '5 minutes','{}'::jsonb,'ROLLBACK_TEST',
      'verifier.repro.eth',$4,$5,$6,'ROLLBACK_TEST','0.0.98765','0.0.12345',now(),'FULL_REFUND_IF_NO_VALID_RECEIPT')`,
      [quoteId, specId, policy.rows[0]!.version, randomUUID(), `sha256:${'c'.repeat(64)}`, `sha256:${randomUUID().replaceAll('-', '').padEnd(64, '0')}`]);
    await client.query(`INSERT INTO jobs(id,quote_id,state,delivery_status,payment_status,anchor_status,refund_status)
      VALUES($1,$2,'QUEUED','PENDING','NOT_APPLICABLE','UNAVAILABLE','NOT_APPLICABLE')`, [jobId, quoteId]);
    if (await claimJobInTransaction(client, 'worker-a', 30)) throw new Error('Unpaid job was claimed.');
    await client.query(`UPDATE jobs SET payment_status='CONFIRMED' WHERE id=$1`, [jobId]);
    if (await claimJobInTransaction(client, 'worker-a', 30)) throw new Error('Unlinked payment flag was accepted.');
    await client.query(`INSERT INTO payment_transfers(id,job_id,operation_id,direction,classification,network,asset,amount_atomic,
      tx_id,transfer_index,confirmation_state,payer,payee)
      VALUES($1,$2,$3,'IN','CUSTOMER_RECEIPT','hedera:testnet','0.0.0',1,$4,0,'CONFIRMED','0.0.333','0.0.12345')`,
      [randomUUID(), jobId, `SYNTHETIC_WRONG_TARGET_${randomUUID()}`, `SYNTHETIC_${randomUUID()}`]);
    if (await claimJobInTransaction(client, 'worker-a', 30)) throw new Error('Payment to wrong recipient was accepted.');
    const matchingTransferId = randomUUID();
    const syntheticPaymentTx = '0.0.333-1796574225-123456789';
    await client.query(`INSERT INTO payment_transfers(id,job_id,operation_id,direction,classification,network,asset,amount_atomic,
      tx_id,transfer_index,confirmation_state,payer,payee)
      VALUES($1,$2,$3,'IN','CUSTOMER_RECEIPT','hedera:testnet','0.0.0',1,$4,0,'CONFIRMED','0.0.333','0.0.98765')`,
      [matchingTransferId, jobId, `SYNTHETIC_MATCH_${randomUUID()}`, syntheticPaymentTx]);
    if (await claimJobInTransaction(client, 'worker-a', 30)) throw new Error('Unobserved payment record was accepted.');
    await client.query(`INSERT INTO payment_chain_observations(transfer_id,network,asset,tx_id,transfer_index,
      consensus_timestamp,amount_atomic,payer,payee,mirror_url)
      VALUES($1,'hedera:testnet','0.0.0',$2,0,'1796574231.123456789',1,
        '0.0.333','0.0.98765',$3)`, [matchingTransferId, syntheticPaymentTx,
      `https://testnet.mirrornode.hedera.com/api/v1/transactions/${syntheticPaymentTx}`]);
    await client.query('SAVEPOINT transfer_guard_probe');
    try {
      await client.query('UPDATE payment_transfers SET amount_atomic=2 WHERE id=$1', [matchingTransferId]);
      throw new Error('Observed transfer mutation was accepted.');
    } catch (error) {
      if ((error as { code?: string }).code !== '23514') throw error;
      await client.query('ROLLBACK TO SAVEPOINT transfer_guard_probe');
    }
    await client.query('SAVEPOINT observation_guard_probe');
    try {
      await client.query('UPDATE payment_chain_observations SET amount_atomic=2 WHERE transfer_id=$1', [matchingTransferId]);
      throw new Error('Chain observation mutation was accepted.');
    } catch (error) {
      if ((error as { code?: string }).code !== '23514') throw error;
      await client.query('ROLLBACK TO SAVEPOINT observation_guard_probe');
    }
    const first = await claimJobInTransaction(client, 'worker-a', 30);
    if (!first || first.id !== jobId || first.recovered || first.leaseGeneration !== '1') throw new Error('First lease was not acquired.');
    const intent = await reserveExecutionIntentInTransaction(client, { jobId, workerId: 'worker-a', generation: '1', templateId: 'synthetic-template', templateBuildId: 'synthetic-build' });
    if (intent.state !== 'RESERVED' || !intent.idempotencyKey) throw new Error('Execution intent was not reserved.');
    const repeated = await reserveExecutionIntentInTransaction(client, { jobId, workerId: 'worker-a', generation: '1', templateId: 'synthetic-template', templateBuildId: 'synthetic-build' });
    if (repeated.idempotencyKey !== intent.idempotencyKey) throw new Error('Execution intent key changed.');
    const created = await recordSandboxCreatedInTransaction(client, { jobId, workerId: 'worker-a', generation: '1', sandboxId: 'synthetic-sandbox-123' });
    if (created.state !== 'SANDBOX_CREATED') throw new Error('Sandbox ID was not stored.');
    if (!await beginSandboxCommandInTransaction(client, { jobId, workerId: 'worker-a', generation: '1', sandboxId: 'synthetic-sandbox-123' })) throw new Error('Command was not started.');
    if (await beginSandboxCommandInTransaction(client, { jobId, workerId: 'worker-a', generation: '1', sandboxId: 'synthetic-sandbox-123' })) throw new Error('Command restarted under same lease.');
    if (await claimJobInTransaction(client, 'worker-b', 30)) throw new Error('Active lease was claimed twice.');
    if (await renewJobLeaseInTransaction(client, jobId, 'worker-a', '2', 30)) throw new Error('Stale generation renewed.');
    if (!await renewJobLeaseInTransaction(client, jobId, 'worker-a', '1', 30)) throw new Error('Current lease did not renew.');
    await client.query(`UPDATE jobs SET lease_until=now()-interval '1 second' WHERE id=$1`, [jobId]);
    const recovered = await claimJobInTransaction(client, 'worker-b', 30);
    if (!recovered?.recovered || recovered.leaseGeneration !== '2') throw new Error('Expired lease was not recovered.');
    const recoveredIntent = await reserveExecutionIntentInTransaction(client, { jobId, workerId: 'worker-b', generation: '2', templateId: 'synthetic-template', templateBuildId: 'synthetic-build' });
    if (recoveredIntent.idempotencyKey !== intent.idempotencyKey || recoveredIntent.state !== 'COMMAND_STARTED') throw new Error('Recovered lease lost execution identity.');
    if (await beginSandboxCommandInTransaction(client, { jobId, workerId: 'worker-b', generation: '2', sandboxId: 'synthetic-sandbox-123' })) throw new Error('Recovered lease restarted ambiguous command.');
    try {
      await reserveExecutionIntentInTransaction(client, { jobId, workerId: 'worker-b', generation: '2', templateId: 'different-template', templateBuildId: 'synthetic-build' });
      throw new Error('Runtime switch was accepted.');
    } catch (error) { if (!(error instanceof DomainError) || error.code !== 'POLICY_DENIED') throw error; }
    await client.query('SAVEPOINT immutable_probe');
    try {
      await client.query(`UPDATE execution_intents SET idempotency_key=$2 WHERE job_id=$1`, [jobId, randomUUID()]);
      throw new Error('Database allowed a changed idempotency key.');
    } catch (error) {
      if (error instanceof Error && error.message === 'Database allowed a changed idempotency key.') throw error;
      if (!(error instanceof Error) || !error.message.includes('execution intent transition denied')) throw error;
      await client.query('ROLLBACK TO SAVEPOINT immutable_probe');
    }
    if (await renewJobLeaseInTransaction(client, jobId, 'worker-a', '1', 30)) throw new Error('Previous worker renewed after recovery.');
    if (!await renewJobLeaseInTransaction(client, jobId, 'worker-b', '2', 30)) throw new Error('Recovered worker could not renew.');
    const events = await client.query<{ event_type: string; lease_generation: string }>('SELECT event_type,lease_generation FROM job_events WHERE job_id=$1 ORDER BY seq', [jobId]);
    const outbox = await client.query<{ count: string }>('SELECT count(*) FROM outbox_events WHERE aggregate_id=$1', [jobId]);
    if (events.rows.length !== 2 || events.rows[0]?.event_type !== 'RUN_STARTED' || events.rows[1]?.event_type !== 'LEASE_RECOVERED' || outbox.rows[0]?.count !== '2') throw new Error('Lease audit or outbox event is incomplete.');
    if (!await completeSandboxCommandInTransaction(client, { jobId, workerId: 'worker-b', generation: '2', sandboxId: 'synthetic-sandbox-123', resultDigest: `sha256:${'f'.repeat(64)}` })) throw new Error('Recovered lease could not store an already obtained result digest.');
    process.stdout.write('LEASE: UNOBSERVED PAYMENT DENIED, SYNTHETIC CHAIN OBSERVATION GATE, FENCED RECOVERY, STABLE EXECUTION KEY, AMBIGUOUS COMMAND RESTART DENIED (ROLLBACK TEST)\n');
  } finally { await client.query('ROLLBACK'); client.release(); await pool.end(); }
}
void main().catch(() => { process.stderr.write('Hosted job lease test failed; no connection details were logged.\n'); process.exitCode = 1; });
