import { config } from 'dotenv';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.ts';
import { admitPublicRepository } from '../packages/core/src/repository.ts';
import { stageRepositoryAdmission } from '../packages/core/src/repository-admissions.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const database = process.env.DATABASE_URL;
  const templateId = process.env.E2B_TEMPLATE_ID;
  const buildId = process.env.E2B_TEMPLATE_BUILD_ID;
  if (databaseConfigState(database) !== 'HOSTED_CONFIGURED' || !database || !templateId || !buildId)
    throw new Error('Hosted database and pinned E2B template required.');
  const admitted = await admitPublicRepository({ repository: 'https://github.com/karagozemin/REPRO',
    commit: '9062ba23009a3b3188b39c3852435acbd6366e68', profile: 'node-builtin-test-v1',
    selector: 'fixtures/remote-node/behavior.node-test.mjs' });
  const existing = await stageRepositoryAdmission(database, admitted, { templateId, buildId });
  if (existing.status !== 'EXISTING' || existing.executionEnabled || existing.paymentEnabled ||
    existing.runtime.ociImageDigest !== null) throw new Error('Staged replay changed state.');
  let changedBuildDenied = false;
  try { await stageRepositoryAdmission(database, admitted, { templateId, buildId: `${buildId}-different` }); }
  catch { changedBuildDenied = true; }
  if (!changedBuildDenied) throw new Error('Build mutation was accepted.');
  const client = new pg.Client({ connectionString: database, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  await client.connect();
  try {
    await client.query('BEGIN');
    for (const operation of [
      'UPDATE repository_admissions SET execution_enabled=true WHERE id=$1',
      'DELETE FROM repository_admissions WHERE id=$1',
    ]) {
      await client.query('SAVEPOINT immutable');
      let denied = false;
      try { await client.query(operation, [existing.id]); } catch { denied = true; }
      await client.query('ROLLBACK TO SAVEPOINT immutable');
      if (!denied) throw new Error('Immutable admission changed.');
    }
    const rows = await client.query<{ count: string }>('SELECT count(*)::text AS count FROM repository_admissions WHERE id=$1', [existing.id]);
    if (rows.rows[0]?.count !== '1') throw new Error('Admission row missing.');
    process.stdout.write('REPOSITORY_ADMISSION: IDEMPOTENT, CHANGED BUILD DENIED, UPDATE/DELETE DENIED, EXECUTION/PAYMENT DISABLED\n');
  } finally { await client.query('ROLLBACK').catch(() => {}); await client.end(); }
}

void main().catch(() => { process.stderr.write('Hosted repository admission test failed; credentials were not logged.\n'); process.exitCode = 1; });
