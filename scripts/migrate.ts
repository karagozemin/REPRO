import { config } from 'dotenv';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import pg from 'pg';
import { databaseConfigState } from '../packages/core/src/database-config.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  if (databaseConfigState(process.env.DATABASE_URL) !== 'HOSTED_CONFIGURED') throw new Error('A valid hosted PostgreSQL DATABASE_URL is required.');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const directory = resolve(process.cwd(), 'infra/migrations');
    const files = (await readdir(directory)).filter(name => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort();
    for (const file of files) {
      const sql = await readFile(resolve(directory, file), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      await client.query('BEGIN');
      try {
        await client.query('SELECT pg_advisory_xact_lock(734381395)');
        await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, checksum char(64) NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())');
        const existing = await client.query<{ checksum: string }>('SELECT checksum FROM schema_migrations WHERE name=$1', [file]);
        if (existing.rows[0]) {
          if (existing.rows[0].checksum.trim() !== checksum) throw new Error(`Migration checksum changed: ${file}`);
          await client.query('COMMIT');
          process.stdout.write(`Already applied: ${file}\n`);
          continue;
        }
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations(name,checksum) VALUES($1,$2)', [file, checksum]);
        await client.query('COMMIT');
        process.stdout.write(`Applied: ${file}\n`);
      } catch (error) { await client.query('ROLLBACK'); throw error; }
    }
  } finally { await client.end(); }
}
void main().catch(() => { process.stderr.write('Migration failed; inspect SQL and database state. Connection details were not logged.\n'); process.exitCode = 1; });
