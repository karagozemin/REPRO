import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database URL required.');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  await client.connect();
  try {
    for (const scenario of ['BALANCED', 'UNBALANCED', 'APPEND_AFTER_FINALIZE'] as const) {
      await client.query('BEGIN');
      try {
        const id = randomUUID();
        await client.query('INSERT INTO journal_batches(id,operation_id,network,asset) VALUES($1,$2,$3,$4)', [id, `test:${randomUUID()}`, 'hedera:testnet', '0.0.0']);
        await client.query('INSERT INTO journal_postings(batch_id,line_no,account,amount_atomic) VALUES($1,1,$2,3),($1,2,$3,$4)', [id, 'asset:cash', 'revenue:external', scenario === 'UNBALANCED' ? -2 : -3]);
        await client.query('UPDATE journal_batches SET finalized_at=now() WHERE id=$1', [id]);
        if (scenario === 'APPEND_AFTER_FINALIZE') {
          let rejected = false;
          try { await client.query('INSERT INTO journal_postings(batch_id,line_no,account,amount_atomic) VALUES($1,3,$2,1)', [id, 'expense:late']); }
          catch (error) { rejected = (error as { code?: string }).code === '23514'; }
          if (!rejected) throw new Error('Finalized batch accepted an appended posting.');
        } else {
          let rejected = false;
          try { await client.query('SET CONSTRAINTS journal_batch_balanced IMMEDIATE'); }
          catch (error) { rejected = (error as { code?: string }).code === '23514'; }
          if (rejected !== (scenario === 'UNBALANCED')) throw new Error('Journal balance constraint did not match expected result.');
        }
        process.stdout.write(`${scenario}: ${scenario === 'BALANCED' ? 'ACCEPTED' : 'REJECTED'}\n`);
      } finally { await client.query('ROLLBACK'); }
    }
  } finally { await client.end(); }
}
void main().catch(() => { process.stderr.write('Hosted journal test failed; no connection details were logged.\n'); process.exitCode = 1; });
