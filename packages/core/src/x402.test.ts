import { describe, expect, it } from 'vitest';
import { discoverHederaFacilitatorTerms } from './x402.js';

const base = 'https://api.testnet.blocky402.com';
const response = (kinds: unknown) => (async () => Response.json({ kinds })) as typeof fetch;

describe('Hedera x402 facilitator discovery', () => {
  it('derives the fee payer from the advertised live protocol shape', async () => {
    const terms = await discoverHederaFacilitatorTerms(base, response([{ scheme: 'exact', network: 'hedera:testnet', x402Version: 2, extra: { feePayer: '0.0.7162784' } }]));
    expect(terms).toEqual({ scheme: 'exact', network: 'hedera:testnet', x402Version: 2, feePayer: '0.0.7162784', asset: '0.0.0' });
  });
  it('fails closed on unsupported version, absent payer or substituted host', async () => {
    await expect(discoverHederaFacilitatorTerms(base, response([{ scheme: 'exact', network: 'hedera:testnet', x402Version: 1, extra: { feePayer: '0.0.1' } }]))).rejects.toThrow();
    await expect(discoverHederaFacilitatorTerms(base, response([{ scheme: 'exact', network: 'hedera:testnet', x402Version: 2 }]))).rejects.toThrow();
    await expect(discoverHederaFacilitatorTerms('https://example.com', response([]))).rejects.toThrow();
  });
});
