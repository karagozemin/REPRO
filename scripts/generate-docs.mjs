import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const entries = [
  ['overview', 'Overview', 'README.md'],
  ['prd', 'Product requirements', 'PRD.md'],
  ['status', 'Implementation status', 'IMPLEMENTATION_STATUS.md'],
  ['queue', 'Implementation queue', 'TODO.md'],
  ['architecture', 'Architecture', 'docs/architecture.md'],
  ['evidence', 'Verified evidence', 'docs/evidence.md'],
  ['deployments', 'Deployments', 'docs/deployments.md'],
  ['sponsors', 'Sponsor readiness', 'docs/sponsor-readiness.md'],
  ['security', 'Security', 'SECURITY.md'],
  ['configuration', 'Configuration', 'docs/configuration.md'],
  ['research', 'Research', 'docs/research.md'],
  ['submission', 'ETHGlobal submission', 'docs/ethglobal-submission.md'],
  ['deployment', 'Deployment', 'docs/deployment.md'],
  ['ens-records', 'ENS records', 'docs/ens-records.md'],
  ['mcp', 'MCP agent tools', 'docs/mcp.md'],
];
const docs = await Promise.all(entries.map(async ([slug, title, path]) => ({ slug, title, path, content: await readFile(resolve(root, path), 'utf8') })));
await mkdir(resolve(root, 'apps/web/generated'), { recursive: true });
await writeFile(resolve(root, 'apps/web/generated/docs.ts'), `export const documents = ${JSON.stringify(docs)} as const;\n`);
