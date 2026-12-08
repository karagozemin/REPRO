import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { GET as listJobs } from '../apps/web/app/api/jobs/route.js';
import { GET as detailJob } from '../apps/web/app/api/jobs/[id]/route.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const token = process.env.OPERATOR_AUTH_SECRET;
  if (!token || !process.env.DATABASE_URL) throw new Error('Operator and hosted database credentials required.');
  const base = 'http://localhost/api/jobs';
  const unauthorized = await listJobs(new Request(base));
  if (unauthorized.status !== 403) throw new Error('Anonymous job read was not denied.');
  const headers = { authorization: `Bearer ${token}` };
  const list = await listJobs(new Request(base, { headers }));
  if (list.status !== 200 || list.headers.get('Cache-Control') !== 'no-store, private')
    throw new Error('Operator job list was unavailable or cacheable.');
  const data = await list.json() as { source: string; items: unknown[]; nextCursor: string | null };
  if (data.source !== 'HOSTED_POSTGRESQL' || !Array.isArray(data.items)) throw new Error('Unexpected hosted job list.');
  const invalid = await listJobs(new Request(`${base}?cursor=invalid`, { headers }));
  if (invalid.status !== 400) throw new Error('Invalid cursor was accepted.');
  const missingId = randomUUID();
  const missing = await detailJob(new Request(`${base}/${missingId}`, { headers }),
    { params: Promise.resolve({ id: missingId }) });
  if (missing.status !== 404) throw new Error('Missing job was not reported.');
  process.stdout.write(`${JSON.stringify({ source: data.source, listedJobs: data.items.length,
    nextPage: data.nextCursor !== null, anonymous: unauthorized.status,
    invalidCursor: invalid.status, missingJob: missing.status, cacheControl: list.headers.get('Cache-Control') })}\n`);
}
void main().catch(() => { process.stderr.write('Hosted job read probe failed; no credentials were logged.\n'); process.exitCode = 1; });
