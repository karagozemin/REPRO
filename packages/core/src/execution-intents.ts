import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { DomainError } from './index.js';

export type ExecutionIntent = {
  jobId: string; operationId: string; idempotencyKey: string;
  templateId: string; templateBuildId: string;
  state: 'RESERVED' | 'SANDBOX_CREATED' | 'COMMAND_STARTED' | 'COMPLETED';
  sandboxId: string | null; resultDigest: string | null;
};

type IntentRow = {
  job_id: string; operation_id: string; idempotency_key: string;
  template_id: string; template_build_id: string; state: ExecutionIntent['state'];
  sandbox_id: string | null; result_digest: string | null;
};

function mapRow(row: IntentRow): ExecutionIntent {
  return { jobId: row.job_id, operationId: row.operation_id,
    idempotencyKey: row.idempotency_key, templateId: row.template_id,
    templateBuildId: row.template_build_id, state: row.state,
    sandboxId: row.sandbox_id, resultDigest: row.result_digest };
}

async function assertCurrentLease(client: pg.PoolClient, jobId: string, workerId: string, generation: string) {
  if (!/^[0-9a-f-]{36}$/.test(jobId) || !/^[A-Za-z0-9_.:-]{1,80}$/.test(workerId) || !/^[1-9][0-9]*$/.test(generation))
    throw new DomainError('INVALID_SPEC', 'Invalid execution lease.');
  const lease = await client.query(`SELECT j.id FROM jobs j JOIN quotes q ON q.id=j.quote_id
    WHERE j.id=$1 AND j.state='RUNNING' AND j.payment_status='CONFIRMED'
    AND j.lease_owner=$2 AND j.lease_generation=$3 AND j.lease_until>now()
    AND EXISTS (SELECT 1 FROM payment_transfers t WHERE t.job_id=j.id
      AND t.direction='IN' AND t.classification='CUSTOMER_RECEIPT'
      AND t.confirmation_state='CONFIRMED' AND t.network=q.network AND t.asset=q.asset
      AND t.amount_atomic=q.price_atomic AND t.payee=q.pay_to
      AND t.payer IS NOT NULL AND t.payer<>'' AND t.payer<>t.payee
      AND t.tx_id IS NOT NULL AND t.tx_id<>'' AND t.transfer_index IS NOT NULL AND t.transfer_index>=0
      AND EXISTS (SELECT 1 FROM payment_chain_observations o WHERE o.transfer_id=t.id
        AND o.network=t.network AND o.asset=t.asset AND o.tx_id=t.tx_id
        AND o.transfer_index=t.transfer_index AND o.amount_atomic=t.amount_atomic
        AND o.payer=t.payer AND o.payee=t.payee))
    FOR UPDATE OF j`,
  [jobId, workerId, generation]);
  if (lease.rowCount !== 1) throw new DomainError('POLICY_DENIED', 'Execution lease is unavailable or stale.');
}

// Caller owns BEGIN/COMMIT. Commit this row before creating any sandbox.
// A recovered worker reuses the same key and build; it cannot switch runtimes.
export async function reserveExecutionIntentInTransaction(client: pg.PoolClient, input: {
  jobId: string; workerId: string; generation: string; templateId: string; templateBuildId: string;
}): Promise<ExecutionIntent> {
  await assertCurrentLease(client, input.jobId, input.workerId, input.generation);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(input.templateId) || !/^[A-Za-z0-9_-]{1,128}$/.test(input.templateBuildId))
    throw new DomainError('INVALID_SPEC', 'Invalid pinned template identity.');
  const operationId = randomUUID();
  await client.query(`INSERT INTO execution_intents(job_id,operation_id,idempotency_key,template_id,template_build_id,state)
    VALUES($1,$2,$3,$4,$5,'RESERVED') ON CONFLICT (job_id) DO NOTHING`,
  [input.jobId, operationId, operationId, input.templateId, input.templateBuildId]);
  const found = await client.query<IntentRow>('SELECT * FROM execution_intents WHERE job_id=$1 FOR UPDATE', [input.jobId]);
  const row = found.rows[0]!;
  if (row.template_id !== input.templateId || row.template_build_id !== input.templateBuildId)
    throw new DomainError('POLICY_DENIED', 'Pinned runtime differs from the original execution intent.');
  return mapRow(row);
}

// Commit the sandbox ID before any source upload or command. Retrying creation
// must pass the persisted idempotency key to the provider.
export async function recordSandboxCreatedInTransaction(client: pg.PoolClient, input: {
  jobId: string; workerId: string; generation: string; sandboxId: string;
}): Promise<ExecutionIntent> {
  await assertCurrentLease(client, input.jobId, input.workerId, input.generation);
  if (!/^[A-Za-z0-9_-]{10,128}$/.test(input.sandboxId)) throw new DomainError('INVALID_SPEC', 'Invalid sandbox ID.');
  const changed = await client.query<IntentRow>(`UPDATE execution_intents SET state='SANDBOX_CREATED',sandbox_id=$2,updated_at=now()
    WHERE job_id=$1 AND state='RESERVED' RETURNING *`, [input.jobId, input.sandboxId]);
  if (changed.rows[0]) return mapRow(changed.rows[0]);
  const found = await client.query<IntentRow>('SELECT * FROM execution_intents WHERE job_id=$1', [input.jobId]);
  const row = found.rows[0];
  if (row?.sandbox_id === input.sandboxId) return mapRow(row);
  throw new DomainError('POLICY_DENIED', 'Sandbox identity conflicts with the original execution.');
}

// Commit this transition BEFORE invoking the untrusted test command. Once it
// exists, an ambiguous crash must never issue the command a second time.
export async function beginSandboxCommandInTransaction(client: pg.PoolClient, input: {
  jobId: string; workerId: string; generation: string; sandboxId: string;
}): Promise<boolean> {
  await assertCurrentLease(client, input.jobId, input.workerId, input.generation);
  const changed = await client.query(`UPDATE execution_intents SET state='COMMAND_STARTED',updated_at=now()
    WHERE job_id=$1 AND state='SANDBOX_CREATED' AND sandbox_id=$2 RETURNING job_id`,
  [input.jobId, input.sandboxId]);
  return changed.rowCount === 1;
}

export async function completeSandboxCommandInTransaction(client: pg.PoolClient, input: {
  jobId: string; workerId: string; generation: string; sandboxId: string; resultDigest: string;
}): Promise<boolean> {
  await assertCurrentLease(client, input.jobId, input.workerId, input.generation);
  if (!/^sha256:[0-9a-f]{64}$/.test(input.resultDigest)) throw new DomainError('INVALID_SPEC', 'Invalid result digest.');
  const changed = await client.query(`UPDATE execution_intents SET state='COMPLETED',result_digest=$3,updated_at=now()
    WHERE job_id=$1 AND state='COMMAND_STARTED' AND sandbox_id=$2 RETURNING job_id`,
  [input.jobId, input.sandboxId, input.resultDigest]);
  return changed.rowCount === 1;
}
