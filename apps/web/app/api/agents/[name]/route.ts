import { resolveAgentRecords } from '../../../../../../packages/core/src/ens';

export const dynamic = 'force-dynamic';
export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const rpcUrl = process.env.ENS_RPC_URL;
  const rootName = process.env.ENS_ROOT_NAME;
  const chainId = Number(process.env.ENS_CHAIN_ID);
  if (!rpcUrl || !rootName || (chainId !== 11155111 && chainId !== 1)) return Response.json({ code: 'PROVIDER_UNAVAILABLE', message: 'ENS configuration unavailable.' }, { status: 503 });
  try { return Response.json(await resolveAgentRecords({ rpcUrl, rootName, chainId }, name)); }
  catch { return Response.json({ code: 'PROVIDER_UNAVAILABLE', message: 'Live ENS resolution failed.' }, { status: 503 }); }
}
