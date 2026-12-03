import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';
import { FIXTURE_DIGEST, PROFILE } from '../../../packages/core/src/index.js';

describe('fixture API workflow', () => {
  it('rejects a low budget, delivers a signed result and never accepts payment', async () => {
    const app = createApp();
    const noIdentity = await app.inject({ method: 'GET', url: '/v1/agents/verifier.example.eth' });
    expect(noIdentity.statusCode).toBe(503);
    const body = { fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selector: 'fails', maxBudgetUnits: '20' };
    const declined = await app.inject({ method: 'POST', url: '/v1/quotes', payload: body });
    expect(declined.statusCode).toBe(422);
    expect(declined.json().code).toBe('UNPROFITABLE');
    const quoted = await app.inject({ method: 'POST', url: '/v1/quotes', payload: { ...body, maxBudgetUnits: '100' } });
    expect(quoted.statusCode).toBe(201);
    expect(quoted.json().payable).toBe(false);
    const quoteId = quoted.json().id as string;
    const purchase = await app.inject({ method: 'POST', url: `/v1/quotes/${quoteId}/purchase` });
    expect(purchase.statusCode).toBe(503);
    const run = await app.inject({ method: 'POST', url: `/v1/quotes/${quoteId}/fixture-run` });
    expect(run.statusCode).toBe(201);
    expect(run.json().verdict).toBe('FAIL');
    expect(run.json().paymentStatus).toBe('NOT_APPLICABLE');
    const repeated = await app.inject({ method: 'POST', url: `/v1/quotes/${quoteId}/fixture-run` });
    expect(repeated.json().id).toBe(run.json().id);
    const receipt = await app.inject({ method: 'GET', url: `/v1/receipts/${run.json().receiptId}` });
    expect(receipt.json().payload.verdict).toBe('FAIL');
    const verified = await app.inject({ method: 'POST', url: '/v1/receipts/verify', payload: receipt.json() });
    expect(verified.json()).toMatchObject({ integrity: 'VALID', chain: 'UNAVAILABLE' });
    await app.close();
  });
});
