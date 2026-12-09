import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { z } from 'zod';
import { canonical, digest, DomainError } from './index.ts';
import { databaseConfigState } from './database-config.ts';

const amount = z.string().regex(/^(0|[1-9][0-9]*)$/).max(78);
const account = z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+$/);
export const policyRulesSchema = z.object({
  paused: z.boolean(), network: z.literal('hedera:testnet'), asset: z.literal('0.0.0'),
  allowedRecipients: z.array(account).max(32),
  perJobCapAtomic: amount, dailyCapAtomic: amount,
  reserveFloorAtomic: amount, approvalThresholdAtomic: amount,
}).strict().superRefine((rules, context) => {
  // Zod can run object refinements even when a string has already failed its
  // regex check. Guard conversion so invalid input yields a validation error.
  if (![rules.perJobCapAtomic, rules.dailyCapAtomic, rules.reserveFloorAtomic,
    rules.approvalThresholdAtomic].every(value => /^(0|[1-9][0-9]*)$/.test(value))) return;
  const perJob = BigInt(rules.perJobCapAtomic);
  if (perJob < 1n || BigInt(rules.dailyCapAtomic) < perJob ||
    BigInt(rules.approvalThresholdAtomic) > perJob ||
    new Set(rules.allowedRecipients).size !== rules.allowedRecipients.length ||
    (!rules.paused && rules.allowedRecipients.length === 0))
    context.addIssue({ code: 'custom', message: 'Policy limits or recipients are inconsistent.' });
});
export type PolicyRules = z.infer<typeof policyRulesSchema>;
export type PolicyVersion = { version: string; rules: PolicyRules; actor: string; createdAt: string };

function parseRules(value: unknown): PolicyRules {
  const result = policyRulesSchema.safeParse(value);
  if (!result.success) throw new DomainError('INVALID_SPEC', 'Invalid spend policy rules.');
  return result.data;
}

function mapRow(row: { version: string; rules: unknown; actor: string; created_at: Date }): PolicyVersion {
  return { version: row.version, rules: parseRules(row.rules), actor: row.actor,
    createdAt: row.created_at.toISOString() };
}

export async function readLatestPolicy(databaseUrl: string): Promise<PolicyVersion | null> {
  if (databaseConfigState(databaseUrl) !== 'HOSTED_CONFIGURED') throw new Error('Hosted policy database unavailable.');
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  await client.connect();
  try {
    const result = await client.query<{ version: string; rules: unknown; actor: string; created_at: Date }>(
      'SELECT version::text,rules,actor,created_at FROM policy_versions ORDER BY version DESC LIMIT 1');
    return result.rows[0] ? mapRow(result.rows[0]) : null;
  } finally { await client.end(); }
}

// Caller owns BEGIN/COMMIT and supplies the exact version displayed to the
// operator. No policy write grants spending authority to a model or key.
export async function appendPolicyInTransaction(client: pg.PoolClient, rulesInput: unknown,
  expectedVersion: string | null): Promise<PolicyVersion> {
  const rules = parseRules(rulesInput);
  if (expectedVersion !== null && !/^[1-9][0-9]*$/.test(expectedVersion))
    throw new DomainError('INVALID_SPEC', 'Invalid expected policy version.');
  await client.query('SELECT pg_advisory_xact_lock(734381396)');
  const latest = await client.query<{ version: string }>(
    'SELECT version::text FROM policy_versions ORDER BY version DESC LIMIT 1 FOR UPDATE');
  const current = latest.rows[0]?.version ?? null;
  if (current !== expectedVersion) throw new DomainError('POLICY_CONFLICT', 'Policy changed; reload before editing.');
  const inserted = await client.query<{ version: string; rules: unknown; actor: string; created_at: Date }>(
    `INSERT INTO policy_versions(rules,actor) VALUES($1::jsonb,'OPERATOR_API')
      RETURNING version::text,rules,actor,created_at`, [JSON.stringify(rules)]);
  const version = mapRow(inserted.rows[0]!);
  await client.query(`INSERT INTO audit_events(id,actor,action,resource_id,details_digest,correlation_id)
    VALUES($1,'OPERATOR_API','POLICY_VERSION_CREATED',$2,$3,$4)`,
  [randomUUID(), version.version, digest(canonical(rules)), randomUUID()]);
  return version;
}

export async function appendPolicy(databaseUrl: string, rules: unknown,
  expectedVersion: string | null): Promise<PolicyVersion> {
  if (databaseConfigState(databaseUrl) !== 'HOSTED_CONFIGURED') throw new Error('Hosted policy database unavailable.');
  const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 8000, statement_timeout: 8000, max: 1 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await appendPolicyInTransaction(client, rules, expectedVersion);
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK').catch(() => {}); throw error; }
  finally { client.release(); await pool.end(); }
}
