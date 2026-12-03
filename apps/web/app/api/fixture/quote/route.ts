import { normalizeSpec, price } from '../../../../../../packages/core/src/index';

export async function POST(request: Request) {
  try {
    const { spec, maxBudgetUnits } = normalizeSpec(await request.json());
    const estimate = price({ compute: 20n, verifier: 0n, inference: 0n, fees: 0n, contingency: 5n, targetMarginBps: 2500n, minimumProfit: 5n }, maxBudgetUnits);
    if (!estimate.accepted) return Response.json({ code: 'UNPROFITABLE', message: 'Budget is below the illustrative fixture estimate.', estimate }, { status: 422 });
    return Response.json({ spec, estimate, payable: false, mode: 'OWNED_FIXTURE', expiresAt: new Date(Date.now() + 300_000).toISOString() });
  } catch { return Response.json({ code: 'INVALID_SPEC', message: 'Only the pinned REPRO-owned fixture is accepted.' }, { status: 400 }); }
}
