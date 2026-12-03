import { randomUUID } from 'node:crypto';
import { executeOwnedFixture, issueReceipt, newSigner, normalizeSpec, price } from '../../../../../../packages/core/src/index';

export async function POST(request: Request) {
  try {
    const { spec, maxBudgetUnits } = normalizeSpec(await request.json());
    const estimate = price({ compute: 20n, verifier: 0n, inference: 0n, fees: 0n, contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n }, maxBudgetUnits);
    if (!estimate.accepted) return Response.json({ code: 'UNPROFITABLE', message: 'Budget is below the illustrative fixture estimate.' }, { status: 422 });
    const signer = newSigner();
    const result = executeOwnedFixture(spec.selector);
    const receipt = issueReceipt({ schemaVersion: '1.0', receiptId: randomUUID(), jobId: randomUUID(), mode: 'OWNED_FIXTURE', spec, verdict: result.verdict, assertion: result.assertion, execution: result.execution, payments: { customerTx: null, inputTxs: [] }, issuedAt: new Date().toISOString(), signerKeyId: signer.keyId }, signer);
    return Response.json({ receipt, note: 'Free owned fixture. Signer key is ephemeral; no Hedera transaction or HCS anchor exists for this receipt.' });
  } catch { return Response.json({ code: 'INVALID_SPEC', message: 'Only the pinned REPRO-owned fixture is accepted.' }, { status: 400 }); }
}
