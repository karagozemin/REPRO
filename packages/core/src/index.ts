import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify, type KeyObject } from 'node:crypto';
import { canonicalize } from 'json-canonicalize';
import { z } from 'zod';

export const FIXTURE_MANIFEST = Object.freeze({ fixtureId: 'repro/arithmetic', version: 1, operation: 'add', operands: [2, 2], expectations: { passes: 4, fails: 5 } });
export const FIXTURE_DIGEST = digest(canonical(FIXTURE_MANIFEST));
export const PROFILE = 'owned-arithmetic-v1';
export const selectors = ['passes', 'fails'] as const;
export const specSchema = z.object({
  fixtureId: z.literal('repro/arithmetic'),
  fixtureDigest: z.string(),
  profile: z.literal(PROFILE),
  selector: z.enum(selectors),
  maxBudgetUnits: z.string().regex(/^(0|[1-9][0-9]*)$/),
}).strict();

export type SpecInput = z.infer<typeof specSchema>;
export type FixtureSpec = Omit<SpecInput, 'maxBudgetUnits'> & { specHash: string };

export function digest(value: string): string {
  return `sha256:${createHash('sha256').update(value).digest('hex')}`;
}

export function canonical(value: unknown): string {
  const result = canonicalize(value);
  if (typeof result !== 'string') throw new Error('Non-JSON value');
  return result;
}

export function normalizeSpec(input: unknown): { spec: FixtureSpec; maxBudgetUnits: bigint } {
  const parsed = specSchema.parse(input);
  if (parsed.fixtureDigest !== FIXTURE_DIGEST) throw new DomainError('INVALID_SPEC', 'Fixture digest does not match the owned fixture.');
  const { maxBudgetUnits: budget, ...fields } = parsed;
  return { spec: { ...fields, specHash: digest(canonical(fields)) }, maxBudgetUnits: BigInt(budget) };
}

export class DomainError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}

export type CostModel = { compute: bigint; verifier: bigint; inference: bigint; fees: bigint; contingency: bigint; targetMarginBps: bigint; minimumProfit: bigint };

export function price(input: CostModel, maxBudget: bigint) {
  const cost = input.compute + input.verifier + input.inference + input.fees + input.contingency;
  if ([input.compute, input.verifier, input.inference, input.fees, input.contingency, input.minimumProfit, maxBudget].some(value => value < 0n) ||
      input.targetMarginBps < 0n || input.targetMarginBps >= 10000n) throw new DomainError('INVALID_SPEC', 'Invalid cost model.');
  const denominator = 10000n - input.targetMarginBps;
  const marginPrice = (cost * 10000n + denominator - 1n) / denominator;
  const minimum = marginPrice > cost + input.minimumProfit ? marginPrice : cost + input.minimumProfit;
  return { estimatedCostUnits: cost.toString(), minimumPriceUnits: minimum.toString(), projectedMarginUnits: (minimum - cost).toString(), accepted: minimum <= maxBudget };
}

export type FixtureReceiptPayload = {
  schemaVersion: '1.0'; receiptId: string; jobId: string; mode: 'OWNED_FIXTURE';
  spec: FixtureSpec; verdict: 'PASS' | 'FAIL'; assertion: { actual: number; expected: number; matched: boolean };
  execution: { outputHash: string; environment: string; durationMs: number; exitCode: number };
  payments: { customerTx: null; inputTxs: [] }; issuedAt: string; signerKeyId: string;
};
export type RemoteReceiptPayload = {
  schemaVersion: '1.0'; receiptId: string; jobId: null; mode: 'REMOTE_PUBLIC_REPO_TEST';
  spec: { repository: string; commit: string; treeSha: string; profile: 'node-builtin-test-v1'; selector: string; specHash: string };
  verdict: 'PASS' | 'FAIL';
  execution: { sandboxId: string; nodeVersion: string; archiveDigest: string; outputHash: string; outboundHttpDenied: true; durationMs: number; exitCode: number };
  payments: { customerTx: null; inputTxs: [] }; issuedAt: string; signerKeyId: string;
};
export type ReceiptPayload = FixtureReceiptPayload | RemoteReceiptPayload;
export type HcsAnchor = { network: 'hedera:testnet'; topicId: string; sequenceNumber: number; transactionId: string; consensusTimestamp: string };
export type Receipt = { payload: ReceiptPayload; payloadHash: string; signature: string; publicKey: string; anchor: HcsAnchor | null };

const DOMAIN = Buffer.from('REPRO-RECEIPT-v1\0');
export function newSigner() {
  const keys = generateKeyPairSync('ed25519');
  const publicKey = keys.publicKey.export({ type: 'spki', format: 'der' }).toString('base64url');
  return { privateKey: keys.privateKey, publicKey, keyId: digest(publicKey) };
}

export function signerFromPkcs8(encoded: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) throw new DomainError('INVALID_SIGNER', 'Receipt signing key format is invalid.');
  const privateKey = createPrivateKey({ key: Buffer.from(encoded, 'base64url'), format: 'der', type: 'pkcs8' });
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new DomainError('INVALID_SIGNER', 'Receipt signing key must be Ed25519.');
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'der' }).toString('base64url');
  return { privateKey, publicKey, keyId: digest(publicKey) };
}

export function exportSignerPkcs8(privateKey: KeyObject) {
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new DomainError('INVALID_SIGNER', 'Receipt signing key must be Ed25519.');
  return privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64url');
}

export function issueReceipt(payload: ReceiptPayload, signer: { privateKey: KeyObject; publicKey: string }): Receipt {
  const payloadHash = digest(canonical(payload));
  const signature = sign(null, Buffer.concat([DOMAIN, Buffer.from(payloadHash)]), signer.privateKey).toString('base64url');
  return { payload, payloadHash, signature, publicKey: signer.publicKey, anchor: null };
}

export function verifyReceipt(value: unknown, expectedPublicKey?: string): { integrity: 'VALID' | 'INVALID'; signerIdentity: 'MATCHED' | 'DIFFERENT' | 'UNAVAILABLE'; chain: 'UNAVAILABLE'; reproducibility: 'NOT_CHECKED'; independence: 'NOT_CLAIMED' } {
  try {
    const receipt = value as Receipt;
    const hash = digest(canonical(receipt.payload));
    const key = { key: Buffer.from(receipt.publicKey, 'base64url'), format: 'der' as const, type: 'spki' as const };
    const valid = hash === receipt.payloadHash && receipt.payload.signerKeyId === digest(receipt.publicKey) &&
      verify(null, Buffer.concat([DOMAIN, Buffer.from(hash)]), key, Buffer.from(receipt.signature, 'base64url'));
    return { integrity: valid ? 'VALID' : 'INVALID', signerIdentity: expectedPublicKey ? receipt.publicKey === expectedPublicKey ? 'MATCHED' : 'DIFFERENT' : 'UNAVAILABLE', chain: 'UNAVAILABLE', reproducibility: 'NOT_CHECKED', independence: 'NOT_CLAIMED' };
  } catch {
    return { integrity: 'INVALID', signerIdentity: 'UNAVAILABLE', chain: 'UNAVAILABLE', reproducibility: 'NOT_CHECKED', independence: 'NOT_CLAIMED' };
  }
}

export function executeOwnedFixture(selector: 'passes' | 'fails') {
  const started = performance.now();
  const actual = FIXTURE_MANIFEST.operands[0]! + FIXTURE_MANIFEST.operands[1]!;
  const expected = FIXTURE_MANIFEST.expectations[selector];
  const matched = actual === expected;
  const output = canonical({ actual, expected, matched });
  return { verdict: matched ? 'PASS' as const : 'FAIL' as const, assertion: { actual, expected, matched }, execution: { outputHash: digest(output), environment: `node:${process.version}`, durationMs: Math.max(0, performance.now() - started), exitCode: matched ? 0 : 1 } };
}
