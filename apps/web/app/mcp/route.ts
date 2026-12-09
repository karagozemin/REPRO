import { createMcpHandler, hostHeaderValidationResponse, McpServer, originValidationResponse } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { FIXTURE_DIGEST, normalizeSpec, price, PROFILE, signerFromPkcs8, verifyReceipt } from '../../../../packages/core/src/index';
import { resolveAgentRecords } from '../../../../packages/core/src/ens';
import { verifyHcsAnchor } from '../../../../packages/core/src/hcs';
import { findPublishedReceipt, inspectPublishedReceipt, listPublishedReceipts } from '../../../../packages/core/src/public-receipts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const text = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value) }] });
const unavailable = (message: string) => ({ content: [{ type: 'text' as const, text: message }], isError: true });

const handler = createMcpHandler(() => {
  const server = new McpServer({ name: 'REPRO', version: '1.1.0' }, {
    instructions: 'REPRO currently offers live ENS discovery, public receipt checks and a clearly non-payable owned fixture quote. No customer payment, arbitrary repository execution or paid verification tool is enabled.',
  });
  server.registerTool('repro_status', {
    description: 'Return the actual capability boundary and public evidence links. Read only.',
  }, async () => text({ product: 'REPRO', mode: 'OWNED_FIXTURE', customerPayments: 'NOT_ENABLED',
    publicRepositoryExecution: 'NOT_ENABLED', paidVerifierProcurement: 'NOT_ENABLED',
    supportedFixture: { id: 'repro/arithmetic', digest: FIXTURE_DIGEST, profile: PROFILE,
      selectors: ['passes', 'fails'] }, receiptsUrl: 'https://repro-fawn-mu.vercel.app/receipts',
    networkUrl: 'https://repro-fawn-mu.vercel.app/network' }));

  server.registerTool('resolve_repro_agent', {
    description: 'Resolve one registered REPRO ENSv2 name live on Sepolia. Missing records fail closed.',
    inputSchema: z.object({ name: z.enum(['repro.eth', 'agent.repro.eth', 'verifier.repro.eth', 'compute.repro.eth']) }).strict(),
  }, async ({ name }) => {
    const rpcUrl = process.env.ENS_RPC_URL;
    if (!rpcUrl || process.env.ENS_ROOT_NAME !== 'repro.eth' || Number(process.env.ENS_CHAIN_ID) !== 11155111)
      return unavailable('ENS resolution is unavailable.');
    try { return text(await resolveAgentRecords({ rpcUrl, rootName: 'repro.eth', chainId: 11155111 }, name)); }
    catch { return unavailable('Live ENSv2 resolution failed or a required record is absent.'); }
  });

  server.registerTool('list_public_receipts', {
    description: 'Read the two published unpaid receipts and freshly check their signatures and HCS anchors.',
  }, async () => {
    try { return text(await listPublishedReceipts(process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL)); }
    catch { return unavailable('Published receipt verification is unavailable.'); }
  });

  server.registerTool('get_public_receipt', {
    description: 'Return one published receipt JSON and a fresh signature/HCS verification result.',
    inputSchema: z.object({ id: z.uuid() }).strict(),
  }, async ({ id }) => {
    const item = findPublishedReceipt(id);
    if (!item) return unavailable('No published receipt has this ID.');
    try { return text({ receipt: item.receipt, verification: await inspectPublishedReceipt(item,
      process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL) }); }
    catch { return unavailable('Published receipt verification is unavailable.'); }
  });

  server.registerTool('verify_receipt_json', {
    description: 'Check an uploaded receipt digest/signature and, when present, its live HCS anchor. Does not assert independent reproducibility.',
    inputSchema: z.object({ receipt: z.unknown() }).strict(),
  }, async ({ receipt }) => {
    try {
      const expected = process.env.RECEIPT_SIGNING_PRIVATE_KEY
        ? signerFromPkcs8(process.env.RECEIPT_SIGNING_PRIVATE_KEY).publicKey : undefined;
      const result = verifyReceipt(receipt, expected);
      const chain = result.integrity === 'VALID' && process.env.HEDERA_HCS_TOPIC_ID &&
        process.env.HEDERA_MIRROR_NODE_URL
        ? await verifyHcsAnchor(receipt, process.env.HEDERA_HCS_TOPIC_ID, process.env.HEDERA_MIRROR_NODE_URL)
        : 'UNAVAILABLE';
      return text({ ...result, chain });
    } catch { return unavailable('Receipt verification failed.'); }
  });

  server.registerTool('quote_owned_fixture', {
    description: 'Price only the free REPRO-owned arithmetic fixture in illustrative units. It is not payable and does not reserve funds.',
    inputSchema: z.object({ selector: z.enum(['passes', 'fails']),
      maxBudgetUnits: z.string().regex(/^(0|[1-9][0-9]{0,17})$/) }).strict(),
  }, async ({ selector, maxBudgetUnits }) => {
    try {
      const { spec, maxBudgetUnits: budget } = normalizeSpec({ fixtureId: 'repro/arithmetic',
        fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selector, maxBudgetUnits });
      const estimate = price({ compute: 20n, verifier: 0n, inference: 0n, fees: 0n,
        contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n }, budget);
      return text({ status: estimate.accepted ? 'ILLUSTRATIVE_QUOTE' : 'UNPROFITABLE',
        spec, estimate, payable: false, asset: 'ILLUSTRATIVE_FIXTURE_UNITS',
        mode: 'OWNED_FIXTURE' });
    } catch { return unavailable('Owned fixture specification is invalid.'); }
  });
  return server;
}, { responseMode: 'json', maxRequestBodySize: 131_072 });

async function serve(request: Request) {
  if (process.env.SERVICE_ROLE === 'verifier') return new Response('Not found', { status: 404 });
  const validation = hostHeaderValidationResponse(request, ['repro-fawn-mu.vercel.app', 'localhost', '127.0.0.1']) ??
    originValidationResponse(request, ['repro-fawn-mu.vercel.app', 'localhost', '127.0.0.1']);
  if (validation) return validation;
  return handler.fetch(request);
}

export const POST = serve;
export const GET = serve;
export const DELETE = serve;
