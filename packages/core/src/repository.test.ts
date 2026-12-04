import { describe, expect, it } from 'vitest';
import { admitPublicRepository, parseRepositoryRequest } from './repository.js';

const commit = 'a'.repeat(40);
const treeSha = 'b'.repeat(40);
const input = { repository: 'https://github.com/example/project', commit, profile: 'node-builtin-test-v1', selector: 'test/behavior.node-test.mjs' };

describe('public repository read-only admission', () => {
  it('rejects mutable refs, hostile URLs and extra commands before any network call', () => {
    for (const bad of [
      { ...input, commit: 'main' },
      { ...input, repository: 'https://github.com.evil.test/example/project' },
      { ...input, repository: 'https://github.com@example.com/example/project' },
      { ...input, repository: 'https://github.com/example/project/tree/main' },
      { ...input, command: 'npm install' },
      { ...input, selector: '../secret.node-test.mjs' },
    ]) expect(() => parseRepositoryRequest(bad)).toThrow();
  });
  it('pins the exact Git commit and rejects incomplete trees and submodules', async () => {
    const makeRequest = (truncated = false, submodule = false) => (async (url: URL | string) => Response.json(String(url).includes('/git/commits/') ? { sha: commit, tree: { sha: treeSha } } : { sha: treeSha, truncated, tree: [{ path: 'package.json', type: 'blob', mode: '100644', size: 100 }, { path: 'pnpm-lock.yaml', type: 'blob', mode: '100644', size: 100 }, { path: input.selector, type: 'blob', mode: '100644', size: 100 }, ...(submodule ? [{ path: 'deps', type: 'commit', mode: '160000' }] : [])] })) as typeof fetch;
    const admitted = await admitPublicRepository(input, makeRequest());
    expect(admitted).toMatchObject({ commit, treeSha, sourceBytes: 300, admission: 'READ_ONLY', executionEnabled: false, paymentEnabled: false });
    expect(admitted.specHash).toMatch(/^sha256:/);
    await expect(admitPublicRepository(input, makeRequest(true))).rejects.toThrow();
    await expect(admitPublicRepository(input, makeRequest(false, true))).rejects.toThrow();
  });
  it('admits only in-tree regular-file symlinks', async () => {
    const linkSha = 'c'.repeat(40);
    const request = (target: string) => (async (url: URL | string) => {
      const path = String(url);
      if (path.includes('/git/commits/')) return Response.json({ sha: commit, tree: { sha: treeSha } });
      if (path.includes('/git/blobs/')) return Response.json({ sha: linkSha, encoding: 'base64', content: Buffer.from(target).toString('base64'), size: Buffer.byteLength(target) });
      return Response.json({ sha: treeSha, truncated: false, tree: [{ path: 'package.json', type: 'blob', mode: '100644', size: 100 }, { path: 'pnpm-lock.yaml', type: 'blob', mode: '100644', size: 100 }, { path: input.selector, type: 'blob', mode: '100644', size: 100 }, { path: 'README.md', type: 'blob', mode: '100644', size: 100 }, { path: 'DOC.md', type: 'blob', mode: '120000', size: target.length, sha: linkSha }] });
    }) as typeof fetch;
    expect((await admitPublicRepository(input, request('README.md'))).admission).toBe('READ_ONLY');
    await expect(admitPublicRepository(input, request('../private'))).rejects.toThrow();
  });
});
