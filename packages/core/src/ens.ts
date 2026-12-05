import { createPublicClient, http, parseAbi, zeroAddress } from 'viem';
import { sepolia, mainnet } from 'viem/chains';
import { normalize } from 'viem/ens';

export function isUsableEnsResolver(address: string | null | undefined): boolean {
  return !!address && address.toLowerCase() !== zeroAddress;
}

// Pinned to the official ENSv2 Sepolia deployment. The canonical proxy currently
// points at an older root registry; the current implementation reads this root.
// Remove the fallback when the proxy is upgraded. Never substitute record values.
const sepoliaRootRegistry = '0xb458d6a3a77919449d03e7a6903c26827c1ec43f';
const sepoliaUniversalResolverImplementation = '0x24e1d8e068620b647ca097f961a61055f4f42d72';
const universalResolverAbi = parseAbi([
  'function ROOT_REGISTRY() view returns (address)',
  'function isENSv2() view returns (bool)',
]);

export async function createEnsClient(config: { rpcUrl: string; chainId: 11155111 | 1 }) {
  const chain = config.chainId === 11155111 ? sepolia : mainnet;
  const transport = http(config.rpcUrl, { timeout: 5000, retryCount: 0 });
  const client = createPublicClient({ chain, transport });
  if (config.chainId !== 11155111) return client;

  const proxy = sepolia.contracts.ensUniversalResolver.address;
  const proxyRoot = await client.readContract({ address: proxy, abi: universalResolverAbi, functionName: 'ROOT_REGISTRY' });
  if (proxyRoot.toLowerCase() === sepoliaRootRegistry) return client;

  const implementation = sepoliaUniversalResolverImplementation;
  const [implementationRoot, isEnsV2] = await Promise.all([
    client.readContract({ address: implementation, abi: universalResolverAbi, functionName: 'ROOT_REGISTRY' }),
    client.readContract({ address: implementation, abi: universalResolverAbi, functionName: 'isENSv2' }),
  ]);
  if (implementationRoot.toLowerCase() !== sepoliaRootRegistry || !isEnsV2) {
    throw new Error('The official ENSv2 Sepolia deployment could not be verified.');
  }
  return createPublicClient({
    chain: { ...sepolia, contracts: { ...sepolia.contracts, ensUniversalResolver: { address: implementation } } },
    transport,
  });
}

export async function resolveAgentRecords(config: { rpcUrl: string; chainId: 11155111 | 1; rootName: string }, requestedName: string) {
  if (!config.rpcUrl || !config.rootName) throw new Error('ENS is not configured.');
  const name = normalize(requestedName);
  const root = normalize(config.rootName);
  if (name !== root && !name.endsWith(`.${root}`)) throw new Error('Name is outside the configured REPRO namespace.');
  const client = await createEnsClient(config);
  const keys = ['description', 'agent-context', 'agent-endpoint[web]', 'agent-endpoint[mcp]'] as const;
  const resolver = await client.getEnsResolver({ name });
  if (!isUsableEnsResolver(resolver)) throw new Error('ENS resolver unavailable.');
  const records = await Promise.all(keys.map(async key => [key, await client.getEnsText({ name, key })] as const));
  if (name === root ? !records[0]?.[1] : !records[1]?.[1]) {
    throw new Error(name === root ? 'ENS root description is missing.' : 'ENS agent context is missing.');
  }
  return { chainId: config.chainId, name, resolver, observedAt: new Date().toISOString(), records: Object.fromEntries(records), serviceIdentityValidated: false, procurementEligible: false };
}
