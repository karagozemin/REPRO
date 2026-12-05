import { describe, expect, it } from 'vitest';
import { findPublishedReceipt, listPublishedReceipts } from './public-receipts.js';

describe('published receipt artifacts', () => {
  it('serves only the two real, signed, unpaid operator artifacts', async () => {
    const records = await listPublishedReceipts();
    expect(records).toHaveLength(2);
    expect(new Set(records.map(record => record.id)).size).toBe(2);
    for (const record of records) {
      expect(record.integrity).toBe('VALID');
      expect(record.signerIdentity).toBe('MATCHED');
      expect(record.chain).toBe('UNAVAILABLE');
      expect(findPublishedReceipt(record.id)?.receipt.payload.payments.customerTx).toBeNull();
      expect(findPublishedReceipt(record.id)?.receipt.anchor?.topicId).toBe('0.0.11765207');
    }
    expect(findPublishedReceipt('not-a-published-receipt')).toBeNull();
  });
});
