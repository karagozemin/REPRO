# REPRO implementation queue

Source of truth: [PRD.md](PRD.md) v1.1. A task is done only when its acceptance evidence appears in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). The full scope remains open.

## Phase A — Safe source and execution (FR-01, FR-02, FR-08, FR-12)

- [x] Read-only GitHub admission at a full commit SHA, with tree/size/symlink/submodule limits. Live API evidence in `docs/evidence.md`.
- [x] Constrained archive fetch to an isolated E2B microVM; never extract or execute source on the app host. The operator CLI pins a predefined Node built-in profile and selected test; real pass/fail sandboxes reported outbound HTTP denied. Public execution remains disabled.
- [x] Capture bounded output, exit code, duration, observed Node version and archive/output hashes. Sign the real remote PASS result and anchor its receipt hash to HCS sequence 2.
- [x] Run a real E2B command-timeout negative test against pinned REPRO-owned code; SDK returned `TimeoutError` and the runner failed closed.
- [x] Enforce a 64 KiB remote output limit; a real 100 KiB output probe failed closed with `OUTPUT_LIMIT`.
- [ ] Add CPU, memory, disk and process pressure negative tests, immutable sandbox image digest and a hardened public execution profile.
- [ ] Connect execution to a durable job. Operator receipts have `jobId: null`; public execution remains disabled until durable job and security gates pass.

## Phase B — Durable business core (FR-04–FR-07, FR-14–FR-19, FR-22, FR-25)

- [x] Configure hosted PostgreSQL 18, apply `0001`/`0002` migrations and test balanced, unbalanced and sealed journal batches with rollback. No test postings persisted.
- [x] Add hosted PostgreSQL worker lease generation, row-locked claim, stale-worker fencing and atomic lease/outbox event write; rollback-only hosted test passed.
- [ ] Store immutable specs, signed quotes, reservations, real jobs, receipts and provider attempts. Add concurrent worker, process-restart and duplicate-operation tests before paid execution.
- [ ] Reconcile real Hedera transfers and fees into distinct customer revenue, funding, affiliated transfers, refunds and external costs. Never show fixture units as revenue.
- [ ] Automate HCS anchoring for paid receipts with idempotent retries and mirror-node confirmation. Two **unpaid** anchors are proven: owned fixture at sequence 1 and operator-run E2B receipt at sequence 2.
- [ ] Publish persistent key history and rotation; connect public receipt links to durable storage. Add audit, health and reconciliation alerts.

## Phase C — Economic network (FR-03, FR-09–FR-13, FR-20–FR-21)

- [x] Read the official x402/Blocky402 protocol docs and discover Hedera testnet v2 `exact` plus fee payer from a fresh bounded `/supported` response; reject unsupported/malformed responses.
- [ ] Implement x402 v2 Hedera 402/verify/settle using the official SDK, durable idempotency and mirror reconciliation. Confirm customer-controlled payment on-chain before queuing; no customer payment has been accepted.
- [ ] Restore live ENSv2 root/subname resolution, then publish web/MCP endpoint records with an authorized delegated signer; verify update/revoke and signed service identity. Current Sepolia reads return the zero resolver; endpoint publication was deferred by the operator.
- [ ] Deploy a separate affiliated verifier with its own signing key and Hedera account; purchase a real input, validate job-bound response and classify ownership honestly.
- [ ] Connect the strict typed planning proposal boundary to a real model, provider scoring, bounded fallback and deterministic signer policy. Injected authority, altered selector and excess resources already fail closed in core tests; the model never approves spending.
- [ ] Expose MCP tools and a typed client that complete the same real paid flow as the web app.

## Phase D — Product, governance and acceptance (FR-18, FR-23–FR-26)

- [ ] Build durable jobs, timeline, treasury, policies, receipt explorer and accessibility audit with live confirmed values only.
- [ ] Verify Bloxchain's current supported deployments, then deploy and test a separate governed EVM reserve with actual allowed/rejected actions. Keep it distinct from Hedera treasury.
- [ ] Obtain an unrelated customer who controls their own payer account; deliver one genuine paid job and obtain consented evidence. This is an external business dependency, never a synthetic test.
- [ ] Run full negative/integration/E2E suite, secret scan, production deployment and sponsor acceptance gates. Update README, evidence register and submission with only confirmed outcomes.

## Current external inputs

- Hosted PostgreSQL URL: **configured locally and connection verified**. It remains only in ignored `.env`; Vercel public routes do not use it yet.
- ENS records: **currently unavailable on Sepolia**; root and subnames return the zero resolver. Authorized operator must diagnose/restore them. Delegated record signer is still missing and endpoint publication was deferred.
- Independent customer and external paid verifier: **not secured**. A same-operator service cannot be called independent.
- LLM, durable artifact storage and Bloxchain credentials: **missing**. Their features remain disabled.
