import { HTTPFacilitatorClient, x402ResourceServer } from '@x402/core/server';
import { ExactHederaScheme } from '@x402/hedera/exact/server';
import { DomainError } from './index.js';
import { discoverHederaFacilitatorTerms } from './x402.js';

const accountId = /^\d+\.\d+\.\d+$/;
const atomicAmount = /^[1-9]\d{0,17}$/;

// Constructs an SDK-native requirement for an already-approved quote. This
// function does not verify, settle, or imply that any payment has occurred.
export async function buildHederaExactRequirements(input: { facilitatorUrl: string; payTo: string; amountAtomic: string; maxTimeoutSeconds: number }) {
  if (!accountId.test(input.payTo) || !atomicAmount.test(input.amountAtomic) || !Number.isInteger(input.maxTimeoutSeconds) || input.maxTimeoutSeconds < 30 || input.maxTimeoutSeconds > 300) {
    throw new DomainError('INVALID_SPEC', 'Invalid Hedera exact payment requirement.');
  }
  const advertised = await discoverHederaFacilitatorTerms(input.facilitatorUrl);
  const client = new HTTPFacilitatorClient({ url: input.facilitatorUrl, timeoutMs: 8000 });
  const server = new x402ResourceServer(client).register('hedera:*', new ExactHederaScheme());
  await server.initialize();
  const requirements = await server.buildPaymentRequirements({
    scheme: 'exact', network: 'hedera:testnet', payTo: input.payTo,
    price: { amount: input.amountAtomic, asset: '0.0.0' },
    maxTimeoutSeconds: input.maxTimeoutSeconds,
  });
  const requirement = requirements[0];
  if (requirements.length !== 1 || !requirement || requirement.scheme !== 'exact' || requirement.network !== 'hedera:testnet' || requirement.amount !== input.amountAtomic || requirement.asset !== '0.0.0' || requirement.payTo !== input.payTo || requirement.extra?.feePayer !== advertised.feePayer) {
    throw new DomainError('PROVIDER_UNAVAILABLE', 'Facilitator and SDK produced inconsistent Hedera requirements.');
  }
  return requirement;
}
