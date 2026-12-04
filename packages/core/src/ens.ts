import { createPublicClient, http, zeroAddress } from 'viem';
import { sepolia, mainnet } from 'viem/chains';
import { normalize } from 'viem/ens';

export function isUsableEnsResolver(address: string | null | undefined): boolean {
  return !!address && address.toLowerCase() !== zeroAddress;
}

export async function resolveAgentRecords(config: { rpcUrl: string; chainId: 11155111 | 1; rootName: string }, requestedName: string) {
  if (!config.rpcUrl || !config.rootName) throw new Error('ENS is not configured.');
  const name = normalize(requestedName);
  const root = normalize(config.rootName);
  if (name !== root && !name.endsWith(`.${root}`)) throw new Error('Name is outside the configured REPRO namespace.');
  const chain = config.chainId === 11155111 ? sepolia : mainnet;
  const client = createPublicClient({ chain, transport: http(config.rpcUrl, { timeout: 5000, retryCount: 0 }) });
  const keys = ['description', 'agent-context', 'agent-endpoint[web]', 'agent-endpoint[mcp]'] as const;
  const resolver = await client.getEnsResolver({ name });
  if (!isUsableEnsResolver(resolver)) throw new Error('ENS resolver unavailable.');
  const records = await Promise.all(keys.map(async key => [key, await client.getEnsText({ name, key })] as const));
  if (!records[1]?.[1]) throw new Error('ENS agent context is missing.');
  return { chainId: config.chainId, name, resolver, observedAt: new Date().toISOString(), records: Object.fromEntries(records), serviceIdentityValidated: false, procurementEligible: false };
}
