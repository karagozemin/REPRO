import pg from 'pg';
import { databaseConfigState } from './database-config.ts';

export async function readTreasuryState(databaseUrl: string) {
  if (databaseConfigState(databaseUrl) !== 'HOSTED_CONFIGURED') throw new Error('Hosted database is unavailable.');
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  await client.connect();
  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const observed = await client.query<{ observed_at: Date }>('SELECT current_timestamp AS observed_at');
    const jobs = await client.query<{ state: string; count: string }>('SELECT state,count(*)::text AS count FROM jobs GROUP BY state ORDER BY state');
    const transfers = await client.query<{ network: string; asset: string; classification: string; confirmation_state: string; count: string; amount_atomic: string }>(
      `SELECT network,asset,classification,confirmation_state,count(*)::text AS count,
        coalesce(sum(amount_atomic),0)::text AS amount_atomic FROM payment_transfers
        GROUP BY network,asset,classification,confirmation_state ORDER BY network,asset,classification,confirmation_state`,
    );
    const reservations = await client.query<{ network: string; asset: string; status: string; count: string; amount_atomic: string }>(
      `SELECT network,asset,status,count(*)::text AS count,coalesce(sum(amount_atomic),0)::text AS amount_atomic
        FROM reservations GROUP BY network,asset,status ORDER BY network,asset,status`,
    );
    const journal = await client.query<{ finalized: string; pending: string }>(
      `SELECT count(*) FILTER (WHERE finalized_at IS NOT NULL)::text AS finalized,
        count(*) FILTER (WHERE finalized_at IS NULL)::text AS pending FROM journal_batches`,
    );
    const outbox = await client.query<{ pending: string }>('SELECT count(*)::text AS pending FROM outbox_events WHERE delivered_at IS NULL');
    await client.query('COMMIT');
    return {
      observedAt: observed.rows[0]!.observed_at.toISOString(),
      source: 'HOSTED_POSTGRESQL',
      reconciliation: 'NOT_IMPLEMENTED',
      moneyUnitPolicy: 'ATOMIC_UNITS_PER_NETWORK_AND_ASSET',
      jobs: jobs.rows,
      transfers: transfers.rows,
      reservations: reservations.rows,
      journal: journal.rows[0]!,
      outbox: outbox.rows[0]!,
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}
