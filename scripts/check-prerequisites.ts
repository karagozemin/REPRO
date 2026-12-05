import { config } from 'dotenv';
import { resolve } from 'node:path';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { normalize } from 'viem/ens';
import { databaseConfigState } from '../packages/core/src/database-config.js';
import { isUsableEnsResolver } from '../packages/core/src/ens.js';
import { discoverHederaFacilitatorTerms } from '../packages/core/src/x402.js';

config({ path: resolve(process.cwd(), '.env'), quiet: true });

const requiredForHedera = ['HEDERA_AGENT_ACCOUNT_ID', 'HEDERA_AGENT_PRIVATE_KEY', 'HEDERA_AGENT_KEY_TYPE'] as const;
const requiredForE2B = ['E2B_API_KEY'] as const;
const requiredForPaidJobs = ['DATABASE_URL', 'RECEIPT_SIGNING_PRIVATE_KEY'] as const;
const requiredForAffiliatedVerifier = ['HEDERA_VERIFIER_ACCOUNT_ID', 'HEDERA_VERIFIER_PRIVATE_KEY', 'HEDERA_VERIFIER_KEY_TYPE', 'VERIFIER_SIGNING_PRIVATE_KEY'] as const;
const missing = (names: readonly string[]) => names.filter(name => !process.env[name]);
const database = databaseConfigState(process.env.DATABASE_URL);
const result = {
  hederaProvisioning: { ready: missing(requiredForHedera).length === 0, missing: missing(requiredForHedera) },
  e2bExecution: { ready: missing(requiredForE2B).length === 0, missing: missing(requiredForE2B) },
  paidJobInfrastructure: { configurationReady: missing(requiredForPaidJobs).length === 0 && database === 'HOSTED_CONFIGURED', missing: missing(requiredForPaidJobs), database, connectionVerified: false },
  affiliatedVerifier: { ready: missing(requiredForAffiliatedVerifier).length === 0, missing: missing(requiredForAffiliatedVerifier) },
  ensRecords: [] as Array<{ name: string; resolverPresent: boolean; contextPresent: boolean; webEndpointPresent: boolean; mcpEndpointPresent: boolean; error?: string }>,
  facilitator: { hederaTestnetExactV2: false, feePayerPresent: false, error: undefined as string | undefined },
};

async function main() {
  if (process.env.ENS_RPC_URL && process.env.ENS_CHAIN_ID === '11155111') {
    const client = createPublicClient({ chain: sepolia, transport: http(process.env.ENS_RPC_URL, { timeout: 8000, retryCount: 0 }) });
    for (const variable of ['ENS_AGENT_NAME', 'ENS_VERIFIER_NAME', 'ENS_COMPUTE_NAME']) {
      const raw = process.env[variable];
      if (!raw) continue;
      const name = normalize(raw);
      try {
        const resolver = await client.getEnsResolver({ name });
        const [context, web, mcp] = await Promise.all(['agent-context', 'agent-endpoint[web]', 'agent-endpoint[mcp]'].map(key => client.getEnsText({ name, key })));
        result.ensRecords.push({ name, resolverPresent: isUsableEnsResolver(resolver), contextPresent: !!context, webEndpointPresent: !!web, mcpEndpointPresent: !!mcp });
      } catch { result.ensRecords.push({ name, resolverPresent: false, contextPresent: false, webEndpointPresent: false, mcpEndpointPresent: false, error: 'resolution failed' }); }
    }
  }
  try {
    const terms = await discoverHederaFacilitatorTerms(process.env.X402_FACILITATOR_URL ?? '');
    result.facilitator.hederaTestnetExactV2 = terms.x402Version === 2;
    result.facilitator.feePayerPresent = !!terms.feePayer;
  } catch { result.facilitator.error = 'supported endpoint unavailable'; }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
void main();
