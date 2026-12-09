import { resolveAgentRecords } from '../../../../../../packages/core/src/ens';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const name = 'verifier.repro.eth';
const key = 'agent-endpoint[web]';
const value = 'https://repro-verifier.vercel.app/verifier';
const base = 'https://repro-verifier.vercel.app';
const headers = { 'Cache-Control': 'no-store' };

export async function GET() {
  try {
    const [page, capability] = await Promise.all([
      fetch(value, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
      fetch(`${base}/api/verifier/capabilities`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }),
    ]);
    if (!page.ok || !capability.ok) throw new Error('Verifier endpoint unavailable.');
    const cap = await capability.json() as { name?: string; service?: string; affiliation?: string;
      paymentStatus?: string; accountId?: string; signerKeyId?: string };
    if (cap.name !== name || cap.service !== 'REPRO_VERIFIER' || cap.affiliation !== 'SAME_OPERATOR' ||
      cap.paymentStatus !== 'NOT_ENABLED' || !/^\d+\.\d+\.\d+$/.test(cap.accountId ?? '') ||
      !/^sha256:[a-f0-9]{64}$/.test(cap.signerKeyId ?? '')) throw new Error('Verifier metadata differs.');
    const rpcUrl = process.env.ENS_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com';
    const resolved = await resolveAgentRecords({ rpcUrl, chainId: 11155111,
      rootName: process.env.ENS_ROOT_NAME ?? 'repro.eth' }, name);
    return Response.json({ chainId: 11155111, name, resolver: resolved.resolver, key, value,
      currentValue: resolved.records[key] ?? null, accountId: cap.accountId,
      signerKeyId: cap.signerKeyId, status: resolved.records[key] === value ? 'ALREADY_PUBLISHED' : 'READY_FOR_WALLET_APPROVAL',
      paymentStatus: 'NOT_ENABLED', affiliation: 'SAME_OPERATOR' }, { headers });
  } catch {
    return Response.json({ code: 'UNAVAILABLE', message: 'Live service or ENS resolver could not be verified.' },
      { status: 503, headers });
  }
}
