import { describe, expect, it } from 'vitest';
import { FIXTURE_DIGEST, PROFILE, executeOwnedFixture, issueReceipt, newSigner, normalizeSpec, type Receipt } from './index.js';
import { fixtureAnchorMessage, verifyHcsAnchor } from './hcs.js';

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
});
