import { config } from 'dotenv';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.js';
import { DomainError } from '../packages/core/src/index.js';
import { appendPolicyInTransaction } from '../packages/core/src/policy-store.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted DB required.');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 1 });
  const client = await pool.connect();
  await client.query('BEGIN');
  try {
    const current = await client.query<{ count: string }>('SELECT count(*)::text AS count FROM policy_versions');
    if (current.rows[0]?.count !== '0') throw new Error('Policy test expects no production policy rows.');
    const rules = { paused: true, network: 'hedera:testnet', asset: '0.0.0',
      allowedRecipients: [], perJobCapAtomic: '100', dailyCapAtomic: '500',
      reserveFloorAtomic: '50', approvalThresholdAtomic: '80' };
    const first = await appendPolicyInTransaction(client, rules, null);
    if (first.rules.paused !== true) throw new Error('Initial synthetic policy was not stored.');
    try {
      await appendPolicyInTransaction(client, rules, null);
      throw new Error('Stale policy version was accepted.');
    } catch (error) {
      if (!(error instanceof DomainError) || error.code !== 'POLICY_CONFLICT') throw error;
    }
    const second = await appendPolicyInTransaction(client, { ...rules, paused: false, allowedRecipients: ['0.0.123'] }, first.version);
    if (BigInt(second.version) !== BigInt(first.version) + 1n) throw new Error('Policy version did not advance.');
    const audit = await client.query<{ count: string }>(`SELECT count(*)::text AS count FROM audit_events
      WHERE action='POLICY_VERSION_CREATED' AND resource_id IN ($1,$2)`, [first.version, second.version]);
    if (audit.rows[0]?.count !== '2') throw new Error('Policy audit trail is incomplete.');
    await client.query('SAVEPOINT policy_guard_probe');
    try {
      await client.query('UPDATE policy_versions SET rules=$1::jsonb WHERE version=$2', [JSON.stringify(rules), first.version]);
      throw new Error('Policy mutation was accepted.');
    } catch (error) {
      if ((error as { code?: string }).code !== '23514') throw error;
      await client.query('ROLLBACK TO SAVEPOINT policy_guard_probe');
    }
    process.stdout.write('POLICY: INITIAL VERSION, STALE EDIT DENIED, AUDITED REVISION, MUTATION REJECTED (SYNTHETIC ROLLBACK TEST)\n');
  } finally { await client.query('ROLLBACK'); client.release(); await pool.end(); }
}
void main().catch(() => { process.stderr.write('Hosted policy test failed; no credentials were logged.\n'); process.exitCode = 1; });
