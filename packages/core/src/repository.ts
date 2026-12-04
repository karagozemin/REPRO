import { z } from 'zod';
import { posix } from 'node:path';
import { canonical, digest, DomainError } from './index.ts';

const sha = /^[0-9a-f]{40}$/;
const segment = /^[A-Za-z0-9_.-]{1,100}$/;
const requestSchema = z.object({ repository: z.string().max(250), commit: z.string().regex(sha), profile: z.literal('node-builtin-test-v1'), selector: z.string().min(1).max(160).regex(/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*\.node-test\.mjs$/) }).strict();

export function parseRepositoryRequest(input: unknown) {
  const value = requestSchema.safeParse(input);
  if (!value.success) throw new DomainError('INVALID_SPEC', 'Provide a public GitHub URL, full lowercase commit SHA and supported profile.');
  let url: URL;
  try { url = new URL(value.data.repository); } catch { throw new DomainError('REPO_NOT_ALLOWED', 'Repository URL is invalid.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password || url.search || url.hash) throw new DomainError('REPO_NOT_ALLOWED', 'Only canonical HTTPS github.com repository URLs are allowed.');
  const parts = url.pathname.replace(/\/$/, '').split('/').slice(1);
  if (parts.length !== 2 || !segment.test(parts[0] ?? '') || !segment.test(parts[1] ?? '')) throw new DomainError('REPO_NOT_ALLOWED', 'Repository path must contain only owner and repository.');
  const owner = parts[0]!;
  const name = parts[1]!.endsWith('.git') ? parts[1]!.slice(0, -4) : parts[1]!;
  if (!segment.test(name) || name === '.' || name === '..') throw new DomainError('REPO_NOT_ALLOWED', 'Repository name is invalid.');
  if (value.data.selector.startsWith('/') || value.data.selector.split('/').some(part => part === '.' || part === '..' || part === '')) throw new DomainError('INVALID_SPEC', 'Test selector must be a repository-relative .node-test.mjs path.');
  return { owner, name, repository: `https://github.com/${owner}/${name}`, commit: value.data.commit, profile: value.data.profile, selector: value.data.selector };
}

async function githubJson(url: URL, request: typeof fetch, maxBytes: number) {
  const response = await request(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'REPRO-repository-admission' } });
  if (response.status === 404) throw new DomainError('INVALID_SPEC', 'Public commit or tree was not found.');
  if (response.status === 403 || response.status === 429) throw new DomainError('RATE_LIMITED', 'GitHub API admission is temporarily unavailable.');
  if (!response.ok || !response.body) throw new DomainError('PROVIDER_UNAVAILABLE', 'GitHub API admission is unavailable.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) throw new DomainError('REPO_NOT_ALLOWED', 'Repository metadata exceeds admission limits.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

export async function admitPublicRepository(input: unknown, request: typeof fetch = fetch) {
  const parsed = parseRepositoryRequest(input);
  const base = `https://api.github.com/repos/${parsed.owner}/${parsed.name}`;
  const commit = await githubJson(new URL(`${base}/git/commits/${parsed.commit}`), request, 250_000) as { sha?: string; tree?: { sha?: string } };
  if (commit.sha !== parsed.commit || !commit.tree?.sha || !sha.test(commit.tree.sha)) throw new DomainError('INVALID_SPEC', 'Commit response does not match the pinned revision.');
  const tree = await githubJson(new URL(`${base}/git/trees/${commit.tree.sha}?recursive=1`), request, 1_500_000) as { sha?: string; truncated?: boolean; tree?: Array<{ path?: string; type?: string; mode?: string; size?: number; sha?: string }> };
  if (tree.sha !== commit.tree.sha || tree.truncated || !Array.isArray(tree.tree) || tree.tree.length > 1500) throw new DomainError('REPO_NOT_ALLOWED', 'Repository tree is too large or incomplete.');
  let bytes = 0;
  const symlinks: Array<{ path: string; sha: string }> = [];
  for (const item of tree.tree) {
    if (item.type === 'commit') throw new DomainError('REPO_NOT_ALLOWED', 'Submodules are not supported.');
    if (item.mode === '120000') {
      if (!item.path || !item.sha || !sha.test(item.sha) || symlinks.length >= 5) throw new DomainError('REPO_NOT_ALLOWED', 'Symlink admission limit exceeded.');
      symlinks.push({ path: item.path, sha: item.sha });
    }
    if (item.type === 'blob') {
      if (typeof item.size !== 'number' || !Number.isSafeInteger(item.size) || item.size < 0 || item.size > 12_000_000) throw new DomainError('REPO_NOT_ALLOWED', 'File exceeds admission limits.');
      bytes += item.size;
    }
  }
  for (const link of symlinks) {
    const blob = await githubJson(new URL(`${base}/git/blobs/${link.sha}`), request, 1500) as { encoding?: string; content?: string; size?: number; sha?: string };
    if (blob.sha !== link.sha || blob.encoding !== 'base64' || typeof blob.content !== 'string' || !Number.isInteger(blob.size) || (blob.size ?? 0) > 256 || !/^[A-Za-z0-9+/=\s]+$/.test(blob.content)) throw new DomainError('REPO_NOT_ALLOWED', 'Symlink target could not be validated.');
    const target = Buffer.from(blob.content, 'base64').toString('utf8');
    if (!target || target.startsWith('/') || target.includes('\\') || target.includes('\0') || target.split('/').includes('..')) throw new DomainError('REPO_NOT_ALLOWED', 'Symlink target escapes the repository.');
    const resolved = posix.normalize(posix.join(posix.dirname(link.path), target));
    if (!tree.tree.some(item => item.path === resolved && item.type === 'blob' && item.mode !== '120000')) throw new DomainError('REPO_NOT_ALLOWED', 'Symlink target is not a regular file in the pinned tree.');
  }
  if (bytes > 20_000_000 || !tree.tree.some(item => item.path === 'package.json' && item.type === 'blob') || !tree.tree.some(item => ['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock'].includes(item.path ?? '') && item.type === 'blob') || !tree.tree.some(item => item.path === parsed.selector && item.type === 'blob' && item.mode !== '120000')) throw new DomainError('REPO_NOT_ALLOWED', 'A small Node repository with package.json, lockfile and selected test is required.');
  const spec = { repository: parsed.repository, commit: parsed.commit, treeSha: tree.sha, profile: parsed.profile, selector: parsed.selector, fileCount: tree.tree.length, sourceBytes: bytes };
  return { ...spec, specHash: digest(canonical(spec)), observedAt: new Date().toISOString(), executionEnabled: false, paymentEnabled: false, admission: 'READ_ONLY' as const };
}
