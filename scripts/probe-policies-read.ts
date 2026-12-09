import { config } from 'dotenv';
import { resolve } from 'node:path';
import { GET } from '../apps/web/app/api/policies/route.js';
import { POST as pause } from '../apps/web/app/api/policies/pause/route.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

async function main() {
  const token = process.env.OPERATOR_AUTH_SECRET;
  if (!token || !process.env.DATABASE_URL) throw new Error('Operator and hosted database credentials required.');
  const base = 'http://localhost/api/policies';
  const anonymous = await GET(new Request(base));
  if (anonymous.status !== 403) throw new Error('Anonymous policy read was not denied.');
  const headers = { authorization: `Bearer ${token}` };
  const current = await GET(new Request(base, { headers }));
  if (current.status !== 200 || current.headers.get('Cache-Control') !== 'no-store, private')
    throw new Error('Hosted policy read was unavailable or cacheable.');
  const data = await current.json() as { policy: { version: string } | null };
  const output: { policyVersion: string | null; anonymous: number; cacheControl: string | null; emptyPause?: number } = {
    policyVersion: data.policy?.version ?? null, anonymous: anonymous.status,
    cacheControl: current.headers.get('Cache-Control') };
  if (!data.policy) {
    const rejected = await pause(new Request(`${base}/pause`, { method: 'POST', headers }));
    if (rejected.status !== 409) throw new Error('Pause without a policy was not rejected.');
    output.emptyPause = rejected.status;
  }
  process.stdout.write(`${JSON.stringify(output)}\n`);
}
void main().catch(() => { process.stderr.write('Hosted policy read probe failed; no credentials were logged.\n'); process.exitCode = 1; });
