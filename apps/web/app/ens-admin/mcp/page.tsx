'use client';

import { useState } from 'react';
import { createPublicClient, createWalletClient, custom, http, parseAbi, toHex, type EIP1193Provider } from 'viem';
import { sepolia } from 'viem/chains';
import { normalize, packetToBytes } from 'viem/ens';

type Plan = { chainId: 11155111; name: 'agent.repro.eth'; resolver: `0x${string}`;
  key: 'agent-endpoint[mcp]'; value: string; currentValue: string | null;
  status: 'READY_FOR_WALLET_APPROVAL' | 'ALREADY_PUBLISHED';
  service: 'REPRO_MCP_READ_ONLY'; customerPayments: 'NOT_ENABLED'; checkedTools: string[]; checkedAt: string };
const abi = parseAbi(['function setText(bytes name,string key,string value)',
  'function supportsInterface(bytes4 interfaceId) view returns (bool)']);
const rpc = 'https://ethereum-sepolia-rpc.publicnode.com';

export default function McpEnsAdminPage() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [txHash, setTxHash] = useState<string | null>(null);

  async function load() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/ens/mcp-record-plan', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) { setMessage(`${data.code}: ${data.message}`); return; }
      setPlan(data as Plan);
    } catch { setMessage('Could not confirm production MCP and ENS records.'); }
    finally { setBusy(false); }
  }

  async function publish() {
    if (!plan || plan.status !== 'READY_FOR_WALLET_APPROVAL') return;
    setBusy(true); setMessage('');
    try {
      const injected = (window as Window & { ethereum?: EIP1193Provider }).ethereum;
      if (!injected) throw new Error('A wallet such as MetaMask is required in this browser.');
      const publicClient = createPublicClient({ chain: sepolia, transport: http(rpc, { timeout: 8000 }) });
      if (await publicClient.getChainId() !== plan.chainId) throw new Error('Sepolia RPC returned the wrong chain.');
      const current = await fetch('/api/ens/mcp-record-plan', { cache: 'no-store' });
      if (!current.ok) throw new Error('Live MCP/ENS plan changed or became unavailable.');
      const fresh = await current.json() as Plan;
      if (fresh.name !== plan.name || fresh.resolver !== plan.resolver || fresh.key !== plan.key ||
        fresh.value !== plan.value || fresh.currentValue !== plan.currentValue ||
        fresh.service !== plan.service) throw new Error('ENS plan changed. Reload before approval.');
      const supports = await publicClient.readContract({ address: plan.resolver, abi,
        functionName: 'supportsInterface', args: ['0xc7279f88'] });
      if (!supports) throw new Error('Resolver does not advertise the ENSv2 text setter.');
      const wallet = createWalletClient({ chain: sepolia, transport: custom(injected) });
      const [account] = await wallet.requestAddresses();
      if (!account) throw new Error('Wallet did not return an account.');
      if (await wallet.getChainId() !== plan.chainId) await wallet.switchChain({ id: plan.chainId });
      const dnsName = toHex(packetToBytes(normalize(plan.name)));
      await publicClient.simulateContract({ address: plan.resolver, abi, functionName: 'setText',
        args: [dnsName, plan.key, plan.value], account });
      const hash = await wallet.writeContract({ address: plan.resolver, abi, functionName: 'setText',
        args: [dnsName, plan.key, plan.value], account, chain: sepolia });
      setTxHash(hash); setMessage('Transaction sent. Waiting for Sepolia confirmation…');
      const receipt = await publicClient.waitForTransactionReceipt({ hash, timeout: 120_000 });
      if (receipt.status !== 'success') throw new Error('Wallet transaction reverted.');
      const checked = await fetch('/api/agents/agent.repro.eth', { cache: 'no-store' });
      const resolved = await checked.json() as { records?: Record<string,string> };
      if (!checked.ok || resolved.records?.[plan.key] !== plan.value)
        throw new Error('Transaction confirmed, but live ENS read-back is pending. Retry the read shortly.');
      setPlan({ ...plan, currentValue: plan.value, status: 'ALREADY_PUBLISHED' });
      setMessage('Confirmed on Sepolia and independently read back through live ENS resolution.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Wallet transaction was not completed.'); }
    finally { setBusy(false); }
  }

  return <main className="shell inner verifier-service"><div className="eyebrow">ENSv2 / OWNER APPROVAL</div>
    <h1>Publish the<br/><em>MCP endpoint.</em></h1>
    <p className="intro">This wallet action changes only <code>agent-endpoint[mcp]</code> for <code>agent.repro.eth</code>. The proposed URL has passed a production MCP client probe. The current tools are read-only or non-payable fixture pricing; no customer purchase is offered.</p>
    <div className="panel"><div className="panel-title"><span>LIVE SERVICE + ENS READ</span><span>SEPOLIA 11155111</span></div>
      <button type="button" disabled={busy} onClick={() => void load()}>{busy ? 'Checking…' : 'Check MCP and ENS ↗'}</button>
      {plan && <><div className="metric"><span>Name</span><strong>{plan.name}</strong></div>
        <div className="metric"><span>Resolver</span><strong className="mono">{plan.resolver}</strong></div>
        <div className="metric"><span>Record</span><strong>{plan.key}</strong></div>
        <div className="metric"><span>Current value</span><strong>{plan.currentValue || 'EMPTY'}</strong></div>
        <div className="metric"><span>Proposed value</span><strong className="mono">{plan.value}</strong></div>
        <div className="metric"><span>Tools / customer payment</span><strong>{plan.checkedTools.length} / {plan.customerPayments}</strong></div>
        <button type="button" disabled={busy || plan.status === 'ALREADY_PUBLISHED'} onClick={() => void publish()}>
          {plan.status === 'ALREADY_PUBLISHED' ? 'Already published' : 'Simulate and approve with MetaMask ↗'}</button>
      </>}
    </div>
    {message && <div className="notice" role="status">{message}</div>}
    {txHash && <div className="notice">Transaction: <a href={`https://sepolia.etherscan.io/tx/${txHash}`}>{txHash} ↗</a></div>}
    <div className="notice">The wallet must hold the resolver text-setting role. No private key is sent to REPRO. This record does not authorize any payment target. <a href="/ens-admin">Verifier web record approval ↗</a></div>
  </main>;
}
