# ETHGlobal Agentic Markets — submission draft

This draft describes the initial hackathon demo scope. Later commits are tracked separately in [implementation status](../IMPLEMENTATION_STATUS.md) and [evidence](evidence.md). The repository does not establish an ETHGlobal portal submission timestamp, so later work must not be represented as part of an earlier submitted artifact without checking the event record.

## Title and short description

**REPRO — Proof is the product.** REPRO is building an autonomous software verification economy. A developer or coding agent should be able to buy independently checkable evidence tied to an immutable test specification, with signed receipts, chain commitments, verifier procurement and transparent unit economics.

## What judges can use today

- Public owned-fixture flow: submit a pinned arithmetic assertion, see an illustrative integer-unit decline/estimate, execute a real pass or fail, download a signed JSON receipt, and verify its integrity. This is free and has no payment or HCS anchor.
- ENSv2-ready live Sepolia reads: `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth` resolve with `description` and `agent-context` text records. Endpoint records are absent; procurement remains disabled.
- Hedera testnet read-only evidence: account `0.0.11764517` and confirmed HCS topic `0.0.11765207`; creation transaction `0.0.11764517@1796574225.178989752` confirmed by the mirror node. Two unpaid operator-signed receipts have confirmed HCS commitments and public proof pages at `/receipts`. No customer payment has been submitted.
- E2B: a real fixed owned-fixture sandbox smoke passed and outbound HTTP was denied. An operator-only rerun endpoint exists; public untrusted repository execution is disabled.
- Documentation UI generated from the actual repository Markdown, including the complete PRD and per-requirement status.

## Honest limitations / sponsor gates

This is not yet a paid end-to-end verification business. There is no unrelated customer payment, outbound paid verifier input, public repository sandbox profile, automated paid-job HCS receipt anchor, reconciled ledger, or Bloxchain governed account. Two operator-signed unpaid receipts have confirmed HCS commitments. Hedera Most Profitable Agent, ENS integration, and ParticleCS sponsor gates are not yet satisfied. Do not claim finalist status or sponsor eligibility from infrastructure evidence alone. See `IMPLEMENTATION_STATUS.md` and `docs/sponsor-readiness.md`.

## Demo video outline (target 2:30–3:30; record only real screens)

1. **0:00–0:20 — Claim and principle.** Show a software claim and explain that REPRO distinguishes assertion outcome from signed evidence and financial settlement.
2. **0:20–1:05 — Working fixture.** Open `/verify`, run both pass and fail assertions, show the estimate and a low-budget `UNPROFITABLE` rejection. State clearly that these are illustrative units and free fixture runs.
3. **1:05–1:35 — Receipt integrity.** Download JSON, use `/receipts/verify`, modify a signed field and show the invalid result. Explain that fixture signer identity and reproducibility are separate checks.
4. **1:35–2:10 — Real integrations.** Open `/agents` and resolve each Sepolia name; show absent endpoints. Open `/network` and `/receipts`, show live Hedera testnet topic creation plus the two actual unpaid HCS receipt commitments. State that no paid job exists.
5. **2:10–2:35 — Isolated execution.** Show recorded E2B smoke evidence or an authenticated operator rerun, including outbound network denial. Do not label it a public repo job.
6. **2:35–3:00 — Evidence and roadmap.** Open `/docs/status` and `/docs/sponsors`, identify missing gates, and give the public GitHub and deployed URL.

A stronger sponsor demo must be recorded only after a genuine unrelated customer payment, actual outbound paid input, HCS receipt anchor, live ENS endpoint/procurement, and ledger evidence exist. Do not splice fixture results into a claimed paid workflow.

## Submission fields to complete after deployment

- Public application URL: https://repro-fawn-mu.vercel.app/ (anonymous HTTP and API checks passed 6 December 2026).
- Public repository: https://github.com/karagozemin/REPRO (public `main`, commit `b0aa4fb` at initial deployment; check current HEAD before submitting).
- Demo video URL: pending actual recording.
- Team members and event registration: confirm in ETHGlobal dashboard.
- Sponsor categories: select only those whose gates pass before the deadline.
