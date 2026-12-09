import { createPublicKey, sign, verify, type KeyObject } from 'node:crypto';
import { z } from 'zod';
import { canonical, digest, DomainError } from './index.ts';

const hash = z.string().regex(/^sha256:[a-f0-9]{64}$/);
const payloadSchema = z.object({ schemaVersion: z.literal('1.0'),
  mode: z.literal('OPERATOR_OWNED_FIXTURE_OBSERVATION'), providerName: z.literal('verifier.repro.eth'),
  affiliation: z.literal('SAME_OPERATOR'), paymentStatus: z.literal('NOT_APPLICABLE'),
  specHash: hash, fixtureDigest: hash, selector: z.enum(['passes','fails']),
  verdict: z.enum(['PASS','FAIL']), actual: z.literal(4), expected: z.union([z.literal(4),z.literal(5)]),
  outputHash: hash, environmentHash: hash, sandboxId: z.string().min(10).max(128),
  templateId: z.string().min(1).max(128), templateBuildId: z.string().min(1).max(128),
  observedAt: z.iso.datetime({ offset: false }), signerKeyId: hash }).strict();
const envelopeSchema = z.object({ payload: payloadSchema, payloadHash: hash,
  publicKey: z.string().regex(/^[A-Za-z0-9_-]+$/).max(500),
  signature: z.string().regex(/^[A-Za-z0-9_-]+$/).max(500) }).strict();
export type VerifierDiagnosticPayload = z.infer<typeof payloadSchema>;
const domain = Buffer.from('REPRO-VERIFIER-DIAGNOSTIC-v1\0');

export function issueVerifierDiagnostic(input: Omit<VerifierDiagnosticPayload, 'schemaVersion' | 'mode' | 'providerName' | 'affiliation' | 'paymentStatus' | 'signerKeyId'>,
  signer: { privateKey: KeyObject; publicKey: string }) {
  if (signer.privateKey.asymmetricKeyType !== 'ed25519' ||
    createPublicKey(signer.privateKey).export({ type: 'spki', format: 'der' }).toString('base64url') !== signer.publicKey)
    throw new DomainError('INVALID_SIGNER', 'Diagnostic signer does not match the public key.');
  if ((input.verdict === 'PASS') !== (input.actual === input.expected))
    throw new DomainError('INVALID_SPEC', 'Diagnostic verdict contradicts the observed assertion.');
  const payload = payloadSchema.parse({ schemaVersion: '1.0', mode: 'OPERATOR_OWNED_FIXTURE_OBSERVATION',
    providerName: 'verifier.repro.eth', affiliation: 'SAME_OPERATOR', paymentStatus: 'NOT_APPLICABLE',
    ...input, signerKeyId: digest(signer.publicKey) });
  const payloadHash = digest(canonical(payload));
  return { payload, payloadHash, publicKey: signer.publicKey,
    signature: sign(null, Buffer.concat([domain, Buffer.from(payloadHash)]), signer.privateKey).toString('base64url') };
}

export function verifyVerifierDiagnostic(input: unknown, expectedPublicKey: string) {
  const parsed = envelopeSchema.safeParse(input);
  if (!parsed.success) throw new DomainError('VERIFIER_INVALID', 'Diagnostic envelope is invalid.');
  const envelope = parsed.data;
  if (envelope.publicKey !== expectedPublicKey || envelope.payload.signerKeyId !== digest(expectedPublicKey) ||
    digest(canonical(envelope.payload)) !== envelope.payloadHash ||
    (envelope.payload.verdict === 'PASS') !== (envelope.payload.actual === envelope.payload.expected))
    throw new DomainError('VERIFIER_INVALID', 'Diagnostic binding is invalid.');
  try {
    const key = createPublicKey({ key: Buffer.from(expectedPublicKey, 'base64url'), format: 'der', type: 'spki' });
    if (key.asymmetricKeyType !== 'ed25519' || !verify(null,
      Buffer.concat([domain, Buffer.from(envelope.payloadHash)]), key, Buffer.from(envelope.signature, 'base64url')))
      throw new Error('signature mismatch');
  } catch { throw new DomainError('VERIFIER_INVALID', 'Diagnostic signature is invalid.'); }
  return envelope;
}
