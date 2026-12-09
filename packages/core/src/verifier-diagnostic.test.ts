import { describe, expect, it } from 'vitest';
import { digest, newSigner } from './index.ts';
import { issueVerifierDiagnostic, verifyVerifierDiagnostic } from './verifier-diagnostic.ts';

const signer = newSigner();
const base = { specHash: digest('spec'), fixtureDigest: digest('fixture'), selector: 'passes' as const,
  verdict: 'PASS' as const, actual: 4 as const, expected: 4 as const,
  outputHash: digest('output'), environmentHash: digest('environment'),
  sandboxId: 'real-sandbox-id-placeholder', templateId: 'template-id',
  templateBuildId: 'build-id', observedAt: '2026-12-09T00:00:00.000Z' };

describe('affiliated verifier diagnostic envelope', () => {
  it('verifies a signed observation and rejects tampering or a wrong key', () => {
    const issued = issueVerifierDiagnostic(base, signer);
    expect(verifyVerifierDiagnostic(issued, signer.publicKey).payload.verdict).toBe('PASS');
    expect(() => verifyVerifierDiagnostic({ ...issued, payload: { ...issued.payload, verdict: 'FAIL' } }, signer.publicKey)).toThrow();
    expect(() => verifyVerifierDiagnostic(issued, newSigner().publicKey)).toThrow();
  });
  it('does not accept a PASS for an observed mismatch', () => {
    expect(() => issueVerifierDiagnostic({ ...base, expected: 5, verdict: 'PASS' }, signer)).toThrow();
  });
});
