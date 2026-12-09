import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { databaseConfigState } from './database-config.ts';
import type { admitPublicRepository } from './repository.ts';

type Admission = Awaited<ReturnType<typeof admitPublicRepository>>;

export async function stageRepositoryAdmission(databaseUrl: string, admitted: Admission,
  runtime: { templateId: string; buildId: string }) {
  if (databaseConfigState(databaseUrl) !== 'HOSTED_CONFIGURED' || !runtime.templateId || !runtime.buildId)
    throw new Error('Hosted staging database or pinned E2B runtime unavailable.');
  const client = new pg.Client({ connectionString: databaseUrl, connectionTimeoutMillis: 8000, statement_timeout: 8000 });
  await client.connect();
  try {
    const row = await client.query<{ id: string; repository: string; commit_sha: string; tree_sha: string;
      profile_id: string; selector: string; source_bytes: number; file_count: number;
      e2b_template_id: string; e2b_template_build_id: string }>(`
      INSERT INTO repository_admissions (id,repository,commit_sha,tree_sha,profile_id,selector,
        spec_hash,source_bytes,file_count,e2b_template_id,e2b_template_build_id,observed_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      ON CONFLICT (spec_hash) DO NOTHING
      RETURNING id,repository,commit_sha,tree_sha,profile_id,selector,source_bytes,file_count,
        e2b_template_id,e2b_template_build_id`,
      [randomUUID(), admitted.repository, admitted.commit, admitted.treeSha, admitted.profile,
        admitted.selector, admitted.specHash, admitted.sourceBytes, admitted.fileCount,
        runtime.templateId, runtime.buildId, admitted.observedAt]);
    if (row.rows[0]) return { status: 'CREATED' as const, id: row.rows[0].id, ...admitted,
      runtime: { provider: 'E2B', templateId: runtime.templateId, buildId: runtime.buildId,
        ociImageDigest: null }, executionEnabled: false as const, paymentEnabled: false as const };
    const existing = await client.query<typeof row.rows[number]>(`
      SELECT id,repository,commit_sha,tree_sha,profile_id,selector,source_bytes,file_count,
        e2b_template_id,e2b_template_build_id FROM repository_admissions WHERE spec_hash=$1`, [admitted.specHash]);
    const found = existing.rows[0];
    if (!found || found.repository !== admitted.repository || found.commit_sha.trim() !== admitted.commit ||
      found.tree_sha.trim() !== admitted.treeSha || found.profile_id !== admitted.profile ||
      found.selector !== admitted.selector || found.source_bytes !== admitted.sourceBytes ||
      found.file_count !== admitted.fileCount || found.e2b_template_id !== runtime.templateId ||
      found.e2b_template_build_id !== runtime.buildId)
      throw new Error('An existing admission has different immutable terms.');
    return { status: 'EXISTING' as const, id: found.id, ...admitted,
      runtime: { provider: 'E2B', templateId: runtime.templateId, buildId: runtime.buildId,
        ociImageDigest: null }, executionEnabled: false as const, paymentEnabled: false as const };
  } finally { await client.end(); }
}
