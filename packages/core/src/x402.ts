import { z } from 'zod';
import { DomainError } from './index.ts';

const account = /^\d+\.\d+\.\d+$/;
const supportedSchema = z.object({
  kinds: z.array(z.object({ scheme: z.string(), network: z.string(), x402Version: z.number().int(), extra: z.object({ feePayer: z.string().optional() }).passthrough().optional() }).passthrough()).max(100),
}).passthrough();

export type HederaFacilitatorTerms = { scheme: 'exact'; network: 'hedera:testnet'; x402Version: 2; feePayer: string; asset: '0.0.0' };

export async function discoverHederaFacilitatorTerms(baseUrl: string, request: typeof fetch = fetch): Promise<HederaFacilitatorTerms> {
  let base: URL;
  try { base = new URL(baseUrl); } catch { throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator URL is invalid.'); }
  if (base.protocol !== 'https:' || base.hostname !== 'api.testnet.blocky402.com' || base.pathname !== '/' || base.username || base.password || base.search || base.hash) throw new DomainError('PROVIDER_UNAVAILABLE', 'Unsupported testnet facilitator endpoint.');
  const response = await request(new URL('/supported', base), { redirect: 'error', signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!response.ok || !response.body) throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator support discovery failed.');
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      total += value.byteLength;
      if (total > 65_536) throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator support response exceeded limit.');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  const parsed = supportedSchema.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  if (!parsed.success) throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator support response was invalid.');
  const kind = parsed.data.kinds.find(item => item.network === 'hedera:testnet' && item.scheme === 'exact' && item.x402Version === 2);
  if (!kind?.extra?.feePayer || !account.test(kind.extra.feePayer)) throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator did not advertise Hedera v2 exact with a fee payer.');
  return { scheme: 'exact', network: 'hedera:testnet', x402Version: 2, feePayer: kind.extra.feePayer, asset: '0.0.0' };
}
