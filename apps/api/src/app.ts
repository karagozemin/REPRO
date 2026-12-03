import Fastify from 'fastify';
import cors from '@fastify/cors';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
import { DomainError, executeOwnedFixture, FIXTURE_DIGEST, issueReceipt, newSigner, normalizeSpec, price, PROFILE, signerFromPkcs8, type FixtureSpec, type Receipt, verifyReceipt } from '../../../packages/core/src/index.js';
import { resolveAgentRecords } from '../../../packages/core/src/ens.js';

type Quote = { id: string; spec: FixtureSpec; expiresAt: string; estimate: ReturnType<typeof price>; payable: false; mode: 'OWNED_FIXTURE' };
export function createApp() {
  const app = Fastify({ logger: { redact: ['req.headers.authorization', 'req.headers.payment-signature'] }, bodyLimit: 16_384 });
  const signer = process.env.RECEIPT_SIGNING_PRIVATE_KEY ? signerFromPkcs8(process.env.RECEIPT_SIGNING_PRIVATE_KEY) : newSigner();
  const quotes = new Map<string, Quote>();
  const jobs = new Map<string, { id: string; quoteId: string; state: 'DELIVERED'; verdict: 'PASS' | 'FAIL'; receiptId: string; paymentStatus: 'NOT_APPLICABLE'; anchorStatus: 'UNAVAILABLE' }>();
  const receipts = new Map<string, Receipt>();
  const quoteJobs = new Map<string, string>();
  app.register(cors, { origin: [/^http:\/\/localhost:\d+$/] });
  app.setErrorHandler((error, request, reply) => {
    const code = error instanceof DomainError ? error.code : error instanceof ZodError ? 'INVALID_SPEC' : 'INTERNAL_ERROR';
    reply.code(code === 'INTERNAL_ERROR' ? 500 : 400).send({ code, message: code === 'INTERNAL_ERROR' ? 'Request failed.' : error instanceof Error ? error.message : 'Invalid request.', retryable: false, correlationId: request.id });
  });
  app.get('/health', async () => ({ status: 'ready', mode: 'OWNED_FIXTURE', payments: 'DISABLED', publicRepoExecution: 'DISABLED' }));
  app.get('/v1/capabilities', async () => ({ mode: 'OWNED_FIXTURE', fixtureId: 'repro/arithmetic', fixtureDigest: FIXTURE_DIGEST, profile: PROFILE, selectors: ['passes', 'fails'], payments: false, publicRepoExecution: false, receiptSignerKeyId: signer.keyId, receiptPublicKey: signer.publicKey, keyPersistence: process.env.RECEIPT_SIGNING_PRIVATE_KEY ? 'CONFIGURED' : 'PROCESS_ONLY' }));
  app.get<{ Params: { name: string } }>('/v1/agents/:name', async (request, reply) => {
    const rpcUrl = process.env.ENS_RPC_URL;
    const rootName = process.env.ENS_ROOT_NAME;
    const chainId = Number(process.env.ENS_CHAIN_ID ?? 11155111);
    if (!rpcUrl || !rootName || (chainId !== 11155111 && chainId !== 1)) return reply.code(503).send({ code: 'PROVIDER_UNAVAILABLE', message: 'ENS resolution is not configured.', retryable: false, correlationId: request.id });
    try { return await resolveAgentRecords({ rpcUrl, rootName, chainId }, request.params.name); }
    catch { return reply.code(503).send({ code: 'PROVIDER_UNAVAILABLE', message: 'ENS resolution failed or required records are absent.', retryable: true, correlationId: request.id }); }
  });
  app.post('/v1/quotes', async (request, reply) => {
    const { spec, maxBudgetUnits } = normalizeSpec(request.body);
    // Fixture estimates are declared test units, never a chain asset or revenue.
    const estimate = price({ compute: 20n, verifier: 0n, inference: 0n, fees: 0n, contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n }, maxBudgetUnits);
    if (!estimate.accepted) return reply.code(422).send({ code: 'UNPROFITABLE', message: 'Budget is below the fixture estimate.', retryable: false, correlationId: request.id, estimate, mode: 'OWNED_FIXTURE' });
    const quote: Quote = { id: randomUUID(), spec, expiresAt: new Date(Date.now() + 300_000).toISOString(), estimate, payable: false, mode: 'OWNED_FIXTURE' };
    quotes.set(quote.id, quote);
    return reply.code(201).send(quote);
  });
  app.get<{ Params: { id: string } }>('/v1/quotes/:id', async (request, reply) => quotes.get(request.params.id) ?? reply.code(404).send({ code: 'NOT_FOUND' }));
  app.post<{ Params: { id: string } }>('/v1/quotes/:id/fixture-run', async (request, reply) => {
    const quote = quotes.get(request.params.id);
    if (!quote) return reply.code(404).send({ code: 'NOT_FOUND' });
    if (Date.now() > Date.parse(quote.expiresAt)) throw new DomainError('QUOTE_EXPIRED', 'The quote expired.');
    const existingId = quoteJobs.get(quote.id);
    if (existingId) return jobs.get(existingId);
    const jobId = randomUUID();
    const receiptId = randomUUID();
    const result = executeOwnedFixture(quote.spec.selector);
    const receipt = issueReceipt({ schemaVersion: '1.0', receiptId, jobId, mode: 'OWNED_FIXTURE', spec: quote.spec, verdict: result.verdict, assertion: result.assertion, execution: result.execution, payments: { customerTx: null, inputTxs: [] }, issuedAt: new Date().toISOString(), signerKeyId: signer.keyId }, signer);
    const job = { id: jobId, quoteId: quote.id, state: 'DELIVERED' as const, verdict: result.verdict, receiptId, paymentStatus: 'NOT_APPLICABLE' as const, anchorStatus: 'UNAVAILABLE' as const };
    receipts.set(receiptId, receipt);
    jobs.set(jobId, job);
    quoteJobs.set(quote.id, jobId);
    return reply.code(201).send(job);
  });
  app.post<{ Params: { id: string } }>('/v1/quotes/:id/purchase', async (_request, reply) => reply.code(503).send({ code: 'PAYMENT_UNAVAILABLE', message: 'Hedera x402 settlement is not configured; no payment was accepted.', retryable: false }));
  app.get<{ Params: { id: string } }>('/v1/jobs/:id', async (request, reply) => jobs.get(request.params.id) ?? reply.code(404).send({ code: 'NOT_FOUND' }));
  app.get<{ Params: { id: string } }>('/v1/receipts/:id', async (request, reply) => receipts.get(request.params.id) ?? reply.code(404).send({ code: 'NOT_FOUND' }));
  app.post('/v1/receipts/verify', async (request) => verifyReceipt(request.body, process.env.RECEIPT_SIGNING_PRIVATE_KEY ? signer.publicKey : undefined));
  return app;
}
