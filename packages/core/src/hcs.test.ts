import { describe, expect, it } from 'vitest';
import { FIXTURE_DIGEST, PROFILE, executeOwnedFixture, issueReceipt, newSigner, normalizeSpec, type Receipt } from './index.js';
import { fixtureAnchorMessage, receiptAnchorMessage, verifyHcsAnchor } from './hcs.js';

describe('HCS fixture commitment verification', () => {
  const signer = newSigner();
  const { spec } = normalizeSpec({ fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selector: 'passes', maxBudgetUnits: '100' });
  const result = executeOwnedFixture('passes');
  const signed = issueReceipt({ schemaVersion: '1.0', receiptId: 'r', jobId: 'j', mode: 'OWNED_FIXTURE', spec, verdict: result.verdict, assertion: result.assertion, execution: result.execution, payments: { customerTx: null, inputTxs: [] }, issuedAt: '2026-12-06T00:00:00.000Z', signerKeyId: signer.keyId }, signer);
  const anchored: Receipt = { ...signed, anchor: { network: 'hedera:testnet', topicId: '0.0.7', sequenceNumber: 1, transactionId: '0.0.8-123-456', consensusTimestamp: '123.789' } };
  it('confirms a matching mirror message and confirmed transaction', async () => {
    const request = (async (url: string | URL) => Response.json(String(url).includes('/messages/') ? { message: Buffer.from(fixtureAnchorMessage(anchored)).toString('base64'), topic_id: '0.0.7', sequence_number: 1, consensus_timestamp: '123.789' } : { transactions: [{ name: 'CONSENSUSSUBMITMESSAGE', entity_id: '0.0.7', result: 'SUCCESS', transaction_id: '0.0.8-123-456', consensus_timestamp: '123.789' }] })) as typeof fetch;
    expect(await verifyHcsAnchor(anchored, '0.0.7', 'https://example.com', request)).toBe('CONFIRMED');
    expect(await verifyHcsAnchor({ ...anchored, anchor: { ...anchored.anchor!, sequenceNumber: 2 } }, '0.0.7', 'https://example.com', request)).toBe('INVALID');
  });
  it('uses a distinct commitment event for real remote execution receipts', async () => {
    const remote = issueReceipt({ schemaVersion: '1.0', receiptId: 'remote-r', jobId: null, mode: 'REMOTE_PUBLIC_REPO_TEST', spec: { repository: 'https://github.com/karagozemin/REPRO', commit: 'a'.repeat(40), treeSha: 'b'.repeat(40), profile: 'node-builtin-test-v1', selector: 'fixtures/remote-node/behavior.node-test.mjs', specHash: 'sha256:' + 'c'.repeat(64) }, verdict: 'PASS', execution: { sandboxId: 'sandbox12345', nodeVersion: 'v20.9.0', archiveDigest: 'sha256:' + 'd'.repeat(64), outputHash: 'sha256:' + 'e'.repeat(64), outboundHttpDenied: true, durationMs: 1000, exitCode: 0 }, payments: { customerTx: null, inputTxs: [] }, issuedAt: '2026-12-07T00:00:00.000Z', signerKeyId: signer.keyId }, signer);
    const withAnchor: Receipt = { ...remote, anchor: anchored.anchor };
    expect(receiptAnchorMessage(withAnchor)).toContain('REMOTE_PUBLIC_REPO_RECEIPT');
    expect(fixtureAnchorMessage(anchored)).toContain('OWNED_FIXTURE_RECEIPT');
    const request = (async (url: string | URL) => Response.json(String(url).includes('/messages/') ? { message: Buffer.from(receiptAnchorMessage(withAnchor)).toString('base64'), topic_id: '0.0.7', sequence_number: 1, consensus_timestamp: '123.789' } : { transactions: [{ name: 'CONSENSUSSUBMITMESSAGE', entity_id: '0.0.7', result: 'SUCCESS', transaction_id: '0.0.8-123-456', consensus_timestamp: '123.789' }] })) as typeof fetch;
    expect(await verifyHcsAnchor(withAnchor, '0.0.7', 'https://example.com', request)).toBe('CONFIRMED');
  });
});
