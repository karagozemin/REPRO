import { randomUUID } from 'node:crypto';
import { executeOwnedFixture, issueReceipt, newSigner, normalizeSpec, price, signerFromPkcs8 } from '../../../../../../packages/core/src/index';

export async function POST(request: Request) {
  try {
    const { spec, maxBudgetUnits } = normalizeSpec(await request.json());
    const estimate = price({ compute: 20n, verifier: 0n, inference: 0n, fees: 0n, contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n }, maxBudgetUnits);
    if (!estimate.accepted) return Response.json({ code: 'UNPROFITABLE', message: 'Budget is below the illustrative fixture estimate.' }, { status: 422 });
    const persistent = process.env.RECEIPT_SIGNING_PRIVATE_KEY;
    const signer = persistent ? signerFromPkcs8(persistent) : newSigner();
    const result = executeOwnedFixture(spec.selector);
    const receipt = issueReceipt({ schemaVersion: '1.0', receiptId: randomUUID(), jobId: randomUUID(), mode: 'OWNED_FIXTURE', spec, verdict: result.verdict, assertion: result.assertion, execution: result.execution, payments: { customerTx: null, inputTxs: [] }, issuedAt: new Date().toISOString(), signerKeyId: signer.keyId }, signer);
    return Response.json({ receipt, note: persistent ? 'Free owned fixture. Signed with the published REPRO key; no Hedera transaction or HCS anchor exists for this receipt.' : 'Free owned fixture. Signer key is ephemeral; no Hedera transaction or HCS anchor exists for this receipt.' });
  } catch { return Response.json({ code: 'INVALID_SPEC', message: 'Only the pinned REPRO-owned fixture is accepted.' }, { status: 400 }); }
}
