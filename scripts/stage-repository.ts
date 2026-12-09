import { config } from 'dotenv';
import { resolve } from 'node:path';
import { admitPublicRepository } from '../packages/core/src/repository.ts';
import { stageRepositoryAdmission } from '../packages/core/src/repository-admissions.ts';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const [repository, commit, selector] = process.argv.slice(2);
  if (!repository || !commit || !selector || !process.env.DATABASE_URL ||
    !process.env.E2B_TEMPLATE_ID || !process.env.E2B_TEMPLATE_BUILD_ID)
    throw new Error('Usage: pnpm stage:repo <public GitHub URL> <full commit SHA> <selected .node-test.mjs path>; hosted database and pinned E2B runtime required.');
  const admitted = await admitPublicRepository({ repository, commit, selector, profile: 'node-builtin-test-v1' });
  const staged = await stageRepositoryAdmission(process.env.DATABASE_URL, admitted,
    { templateId: process.env.E2B_TEMPLATE_ID, buildId: process.env.E2B_TEMPLATE_BUILD_ID });
  process.stdout.write(JSON.stringify(staged, null, 2) + '\n');
}

void main().catch(() => { process.stderr.write('Repository staging failed. No credentials or repository response were logged.\n'); process.exitCode = 1; });
