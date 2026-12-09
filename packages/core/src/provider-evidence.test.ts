import { sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { canonical, digest, newSigner } from './index.ts';
import { issueProviderQuote, issueProviderResult, verifyProviderQuote, verifyProviderResult } from './provider-evidence.ts';

const signer = newSigner();
const identity = { name: 'verifier.repro.eth', publicKey: signer.publicKey, paymentTarget: '0.0.12345', affiliation: 'SAME_OPERATOR' as const };
const jobSpecHash = digest('pinned-job-spec');
const quoteId = '18b43e0e-f17c-41c2-8483-27810307d533';
const resultId = '769856c6-3d6d-4aa8-a494-ff9a4b09c33a';
const now = new Date('2026-12-08T12:00:00.000Z');
const base = { schemaVersion: '1.0', providerName: identity.name, jobSpecHash, signerKeyId: signer.keyId, issuedAt: '2026-12-08T11:59:00.000Z', expiresAt: '2026-12-08T12:04:00.000Z' };
const quote = { ...base, quoteId, affiliation: identity.affiliation, network: 'hedera:testnet', asset: '0.0.0', payTo: identity.paymentTarget, priceAtomic: '100000' };
const result = { ...base, resultId, quoteId, verdict: 'PASS', outputHash: digest('observed-output'), environmentHash: digest('observed-environment') };

function envelope(payload: unknown, kind: 'QUOTE' | 'RESULT') {
  const payloadHash = digest(canonical(payload));
  const signature = sign(null, Buffer.concat([Buffer.from(`REPRO-PROVIDER-${kind}-v1\0`), Buffer.from(payloadHash)]), signer.privateKey).toString('base64url');
  return { payload, payloadHash, publicKey: signer.publicKey, signature };
}

describe('job-bound provider evidence', () => {
  it('issues strict signed affiliated quote and result envelopes', () => {
    const signedQuote = issueProviderQuote({ identity, jobSpecHash, quoteId, priceAtomic: '100000', now, signer });
    expect(verifyProviderQuote(signedQuote, { identity, jobSpecHash, now }).payload.payTo).toBe(identity.paymentTarget);
    const signedResult = issueProviderResult({ identity, jobSpecHash, quoteId, resultId, verdict: 'PASS',
      outputHash: digest('actual output'), environmentHash: digest('actual environment'), now, signer });
    expect(verifyProviderResult(signedResult, { identity, jobSpecHash, quoteId, now }).payload.verdict).toBe('PASS');
    expect(() => issueProviderQuote({ identity, jobSpecHash, quoteId, priceAtomic: '0', now, signer })).toThrow();
    expect(() => issueProviderResult({ identity, jobSpecHash, quoteId, resultId, verdict: 'PASS',
      outputHash: digest('output'), environmentHash: digest('env'), now,
      signer: { privateKey: newSigner().privateKey, publicKey: signer.publicKey } })).toThrow();
  });
  it('accepts valid signed quote and result under a pinned identity', () => {
    expect(verifyProviderQuote(envelope(quote, 'QUOTE'), { identity, jobSpecHash, now }).payload.quoteId).toBe(quoteId);
    expect(verifyProviderResult(envelope(result, 'RESULT'), { identity, jobSpecHash, quoteId, now }).payload.resultId).toBe(resultId);
  });
  it('rejects tampering, wrong job/quote, unexpected key and invalid schema', () => {
    const signedResult = envelope(result, 'RESULT');
    expect(() => verifyProviderResult({ ...signedResult, payload: { ...result, verdict: 'FAIL' } }, { identity, jobSpecHash, quoteId, now })).toThrow();
    expect(() => verifyProviderResult(signedResult, { identity, jobSpecHash: digest('other-job'), quoteId, now })).toThrow();
    expect(() => verifyProviderResult(signedResult, { identity, jobSpecHash, quoteId: '2989bdbd-4f52-46d0-9042-6b15606e27bb', now })).toThrow();
    expect(() => verifyProviderResult(signedResult, { identity: { ...identity, publicKey: newSigner().publicKey }, jobSpecHash, quoteId, now })).toThrow();
    expect(() => verifyProviderResult(envelope({ ...result, unauthorized: true }, 'RESULT'), { identity, jobSpecHash, quoteId, now })).toThrow();
    expect(() => verifyProviderQuote(envelope({ ...quote, affiliation: 'INDEPENDENT_OPERATOR' }, 'QUOTE'), { identity, jobSpecHash, now })).toThrow();
    expect(() => verifyProviderQuote(envelope(quote, 'QUOTE'), { identity: { ...identity, paymentTarget: '0.0.99999' }, jobSpecHash, now })).toThrow();
  });
  it('rejects expired or excessive validity windows', () => {
    expect(() => verifyProviderQuote(envelope(quote, 'QUOTE'), { identity, jobSpecHash, now: new Date('2026-12-08T12:05:00.000Z') })).toThrow();
    expect(() => verifyProviderResult(envelope({ ...result, expiresAt: '2026-12-08T12:10:00.000Z' }, 'RESULT'), { identity, jobSpecHash, quoteId, now })).toThrow();
  });
});
