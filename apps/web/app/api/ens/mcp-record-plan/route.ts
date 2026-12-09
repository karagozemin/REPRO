import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { resolveAgentRecords } from '../../../../../../packages/core/src/ens';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const name = 'agent.repro.eth';
const key = 'agent-endpoint[mcp]';
const value = 'https://repro-fawn-mu.vercel.app/mcp';
const headers = { 'Cache-Control': 'no-store' };

export async function GET() {
  if (process.env.SERVICE_ROLE === 'verifier') return Response.json({ code: 'UNAVAILABLE' }, { status: 503, headers });
  const client = new Client({ name: 'repro-ens-record-health', version: '1.0.0' });
  try {
    const transport = new StreamableHTTPClientTransport(new URL(value));
    await client.connect(transport);
    const tools = (await client.listTools()).tools.map(tool => tool.name);
    if (!['repro_status', 'resolve_repro_agent', 'list_public_receipts', 'get_public_receipt',
      'verify_receipt_json', 'quote_owned_fixture'].every(tool => tools.includes(tool)) ||
      tools.some(tool => /purchase|pay|settle/i.test(tool))) throw new Error('MCP capability set differs.');
    const statusResult = await client.callTool({ name: 'repro_status', arguments: {} });
    if (statusResult.isError || statusResult.content?.[0]?.type !== 'text') throw new Error('MCP status unavailable.');
    const status = JSON.parse(statusResult.content[0].text) as { customerPayments?: string; paidVerifierProcurement?: string };
    if (status.customerPayments !== 'NOT_ENABLED' || status.paidVerifierProcurement !== 'NOT_ENABLED')
      throw new Error('MCP payment boundary differs.');
    const rpcUrl = process.env.ENS_RPC_URL;
    if (!rpcUrl || process.env.ENS_ROOT_NAME !== 'repro.eth' || Number(process.env.ENS_CHAIN_ID) !== 11155111)
      throw new Error('ENS configuration unavailable.');
    const resolved = await resolveAgentRecords({ rpcUrl, rootName: 'repro.eth', chainId: 11155111 }, name);
    return Response.json({ chainId: 11155111, name, resolver: resolved.resolver,
      key, value, currentValue: resolved.records[key] ?? null,
      status: resolved.records[key] === value ? 'ALREADY_PUBLISHED' : 'READY_FOR_WALLET_APPROVAL',
      service: 'REPRO_MCP_READ_ONLY', customerPayments: 'NOT_ENABLED',
      checkedTools: tools, checkedAt: new Date().toISOString() }, { headers });
  } catch {
    return Response.json({ code: 'UNAVAILABLE', message: 'Production MCP service or live ENS resolver could not be verified.' },
      { status: 503, headers });
  } finally { await client.close().catch(() => {}); }
}
