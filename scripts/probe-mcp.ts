import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const url = new URL(process.argv[2] ?? 'http://localhost:3000/mcp');
if ((url.origin !== 'http://localhost:3000' && url.origin !== 'https://repro-fawn-mu.vercel.app') ||
    url.pathname !== '/mcp' || url.search || url.hash) throw new Error('Unsupported REPRO MCP endpoint.');

async function main() {
  const client = new Client({ name: 'repro-integration-probe', version: '1.0.0' });
  const transport = new StreamableHTTPClientTransport(url);
  await client.connect(transport);
  try {
    const tools = (await client.listTools()).tools.map(tool => tool.name).sort();
    const expected = ['get_public_receipt', 'list_public_receipts', 'quote_owned_fixture',
      'repro_status', 'resolve_repro_agent', 'verify_receipt_json'].sort();
    if (JSON.stringify(tools) !== JSON.stringify(expected)) throw new Error('MCP tool inventory differs.');
    async function call(name: string, args: Record<string, unknown>) {
      const result = await client.callTool({ name, arguments: args });
      if (result.isError || !result.content || result.content[0]?.type !== 'text')
        throw new Error(`MCP tool ${name} returned an error.`);
      return JSON.parse(result.content[0].text) as Record<string, unknown>;
    }
    const status = await call('repro_status', {});
    if (status.customerPayments !== 'NOT_ENABLED' || status.paidVerifierProcurement !== 'NOT_ENABLED')
      throw new Error('MCP capability boundary changed.');
    const ens = await call('resolve_repro_agent', { name: 'verifier.repro.eth' });
    if (ens.name !== 'verifier.repro.eth' || !ens.resolver ||
        !(ens.records as Record<string, unknown>)?.['agent-context']) throw new Error('Live ENS MCP resolution failed.');
    const listed = await call('list_public_receipts', {});
    if (!Array.isArray(listed) || listed.length !== 2 || listed.some(item => item.chain !== 'CONFIRMED'))
      throw new Error('Published receipt MCP checks failed.');
    const receiptId = listed[0]?.id;
    if (typeof receiptId !== 'string') throw new Error('Published receipt ID missing.');
    const detail = await call('get_public_receipt', { id: receiptId });
    if ((detail.verification as Record<string, unknown>)?.integrity !== 'VALID') throw new Error('MCP receipt integrity failed.');
    const checked = await call('verify_receipt_json', { receipt: detail.receipt });
    if (checked.integrity !== 'VALID' || checked.chain !== 'CONFIRMED') throw new Error('MCP JSON verification failed.');
    const declined = await call('quote_owned_fixture', { selector: 'passes', maxBudgetUnits: '1' });
    if (declined.status !== 'UNPROFITABLE' || declined.payable !== false)
      throw new Error('MCP fixture quote did not decline safely.');
    process.stdout.write(`${JSON.stringify({ url: url.toString(), tools,
      ens: { name: ens.name, resolver: ens.resolver },
      publishedReceipts: listed.map(item => ({ id: item.id, chain: item.chain })),
      verifiedReceiptId: receiptId, quote: declined.status, customerPayments: status.customerPayments })}\n`);
  } finally { await client.close(); }
}
void main().catch(() => { process.stderr.write('MCP integration probe failed; no credentials were logged.\n'); process.exitCode = 1; });
