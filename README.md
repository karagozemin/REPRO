<p align="center"><img src="REPRO%20Neon-Lime%20Layered%20R%20Logo.png" alt="REPRO layered R logo" width="152"></p>

# REPRO

**Proof is the product.** REPRO is an autonomous software verification economy in development. Its intended customer buys evidence that a defined behavior really occurs at a specific, immutable code revision. The evidence is a portable receipt: the exact test specification, observed outcome, output digest, signer identity, and independently checkable chain reference. A FAIL can be a successfully delivered result when the requested behavior did not occur.

The [public deployment](https://repro-fawn-mu.vercel.app) already lets anyone run a **free, REPRO-owned fixture**, inspect two authentic **unpaid, HCS-anchored receipts**, verify receipt integrity, inspect read-only GitHub admission, resolve real ENSv2 names, and read live Hedera infrastructure. An operator can inspect actual hosted job records through a separate access-controlled view. An operator also executed a pinned REPRO-owned public-repository test in an isolated E2B sandbox and anchored its signed PASS receipt. A separate **same-operator x402 transfer** and its HCS audit event are now independently checkable on the [Network screen](https://repro-fawn-mu.vercel.app/network). **Customer payments, paid verifier procurement, and public execution of arbitrary repositories are not enabled.** See the [implementation matrix](IMPLEMENTATION_STATUS.md) for the status of every PRD requirement.

**Explore:** [Live product](https://repro-fawn-mu.vercel.app) · [Public proofs](https://repro-fawn-mu.vercel.app/receipts) · [MCP agent tools](docs/mcp.md) · [Architecture and trust boundaries](docs/architecture.md) · [Evidence register](docs/evidence.md) · [Full PRD](PRD.md) · [Narrated demo film](REPRO-DEMO.mp4)

The ENS owner approved two Sepolia records through MetaMask. The [agent MCP record](https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth) and [affiliated verifier web record](https://repro-fawn-mu.vercel.app/api/agents/verifier.repro.eth) now resolve live, with successful [transaction receipts and read-back evidence](evidence/ens-endpoint-publication-2026-12-09.json). These URLs describe currently operational, non-payable services. They do not authorize procurement or prove an independent verifier.

> The 3:50 demo film captures an earlier build. The live product and linked evidence below are the source of truth for features added afterward. Neither the film nor this repository claims a completed paid verification economy.

## The product in one minute

A coding agent can say that a patch fixes a bug. REPRO asks a narrower, testable question: **at this commit, under this declared profile, does this assertion pass?** The full product will price the work, decline uneconomic requests, accept a customer payment, execute the pinned revision in isolation, purchase a second verification input, compare results, sign a receipt, anchor its digest to Hedera Consensus Service (HCS), and reconcile real costs and revenue. The agent's financial authority is constrained by deterministic policy rather than by model output.

The present release proves several components of that loop without pretending the missing economic legs have occurred. It also has strict job-bound provider quote/result signature validation, payment-target binding, append-only PostgreSQL replay claims, a deterministic atomic-unit offer decision, a signed customer-quote boundary with durable immutable storage, and a defined assertion comparator that reports runtime differences separately. The paid-job claim gate now requires both a quote-matched confirmed transfer and its immutable Hedera mirror observation; two-session PostgreSQL tests cover lock recovery. A durable execution intent pins one E2B sandbox-creation key and template build per job and denies a second command start after lease recovery. These guards have **not** processed an actual customer payment, run a deployed worker, or passed a real process-restart test. A private E2B runtime template has a recorded provider build ID and a real REPRO-owned test run under that build, but no OCI image digest or public-code security approval. The tested boundaries have not processed a live provider offer, customer quote or result.

| Capability | What works now | Release boundary |
|---|---|---|
| Specification and execution | Immutable owned fixture; read-only admission of public GitHub commits; one real commit staged immutably in hosted PostgreSQL with its E2B build ID; operator-run pinned REPRO test in E2B | No OCI image digest, paid job or approved public untrusted-repository execution |
| Evidence | Canonical SHA-256 receipt digest, Ed25519 signature, JSON verifier, two public receipt pages with live HCS checks | Operator attestations do not prove independent execution; new fixture receipts are not automatically anchored |
| Identity | `repro.eth` and three subnames resolve on Sepolia through the verified original ENSv2 hierarchy; [agent MCP](https://sepolia.etherscan.io/tx/0x6f6cba5f8c615cbde894ee0b71ae124b081bdf1589803fcb5f51dcd7e987beb1) and [verifier web](https://sepolia.etherscan.io/tx/0xdd11eff8982720683c2d17aecac8d489467937b49c209d0b222eee5b5f5b5e8a) URLs were published by the owner and read back live | No signed provider identity binding or paid procurement; canonical proxy root still differs |
| Hedera | Real testnet agent and affiliated verifier accounts, confirmed topic creation, two receipt commitments and one [internal economic event](evidence/x402-affiliated-hcs-2026-12-09.json) on topic `0.0.11765207`; an actual [same-operator x402 transfer](evidence/x402-affiliated-transfer-2026-12-09.json) confirmed by the mirror | No customer payment, paid verifier result or realized revenue; internal transfers are not revenue |
| Economics and storage | Integer fixture pricing/decline, spend-policy guards, hosted PostgreSQL migrations, journal and lease tests, immutable mirror-observation gate, operator-only treasury, jobs and policy history | No paid job rows, independent signer or chain-reconciled financial statements |
| Affiliated verifier | Separate [Hedera testnet account](https://testnet.mirrornode.hedera.com/api/v1/accounts/0.0.11799043), [live verifier service](https://repro-verifier.vercel.app/verifier), on-chain web URL and Ed25519 key; real [production E2B diagnostic](evidence/verifier-production-2026-12-09.json) signed and locally checked | Same operator, unpaid diagnostic; no paid provider result, ENS signer-key binding or customer corroboration |
| x402 | Live Blocky402 `/supported` discovery in the [Network view](https://repro-fawn-mu.vercel.app/network); a one-shot agent-to-affiliated-verifier 0.001 testnet HBAR transfer was verified and settled through the facilitator, then confirmed on the mirror | No public 402 purchase route, durable settlement binding or unrelated customer payment |
| Agent interface | [Streamable HTTP MCP endpoint](https://repro-fawn-mu.vercel.app/mcp) with six read/fixture-quote tools; official client probe checked live ENS, both HCS receipts and `UNPROFITABLE` decline | No paid purchase or durable job tool; MCP cannot complete a customer transaction yet |

For a detailed system map, current versus intended deployment boundaries, failure behavior, and trust model, read [Architecture](docs/architecture.md). The [security model](SECURITY.md), [deployment record](docs/deployments.md), and [evidence register](docs/evidence.md) document the claims separately.

## Try the live evidence

1. **Run a real owned assertion.** Open [Verify](https://repro-fawn-mu.vercel.app/verify), select **Expected fail**, keep the 100-unit illustrative fixture budget, request an estimate, and execute. The FAIL verdict means the assertion did not match; it is still a delivered fixture result. Download the signed JSON.
2. **Check tampering.** Upload that JSON at [Receipt check](https://repro-fawn-mu.vercel.app/receipts/verify). Integrity should be `VALID`; chain confirmation is `UNAVAILABLE` for a fresh unanchored run. Change a signed payload field and upload again: integrity becomes `INVALID`.
3. **Inspect anchored proof.** Open [Public proofs](https://repro-fawn-mu.vercel.app/receipts). The owned-fixture and operator-run E2B receipts each have a stable page, signer check, live HCS message/transaction check, raw JSON and clear payment/independence labels. This is the strongest currently published execution evidence.
4. **Test an economic refusal.** Request a fixture estimate with budget `1`. The API returns `UNPROFITABLE` before payment or execution. These are fixture units, not HBAR or revenue.
5. **Inspect live infrastructure.** [Agents](https://repro-fawn-mu.vercel.app/agents) resolves Sepolia records at request time; [Network](https://repro-fawn-mu.vercel.app/network) reads the Hedera mirror and live x402 facilitator support while explicitly showing payment as disabled; [Repository intake](https://repro-fawn-mu.vercel.app/repositories) checks a public GitHub URL and full 40-character commit SHA without executing its code.
6. **Connect an agent.** Run `pnpm probe:mcp https://repro-fawn-mu.vercel.app/mcp` or use the [MCP configuration](docs/mcp.md). The tools read actual ENS and HCS evidence and price only a non-payable owned fixture.

The [Treasury](https://repro-fawn-mu.vercel.app/treasury) page requires an operator token. It reads hosted PostgreSQL aggregates and currently shows no job, payment, reservation or journal rows. It explicitly marks chain reconciliation as unfinished and does not infer revenue from wallet balance.

The operator [Policy](https://repro-fawn-mu.vercel.app/policies) view reads actual hosted revisions, rejects stale edits and can append an audited pause. A rollback-only hosted test proved revision and audit immutability. There is currently no production policy version; configuring one cannot move funds until a separate signer and atomic reservation boundary are built. See [Architecture](docs/architecture.md) and the [requirement matrix](IMPLEMENTATION_STATUS.md#later-development-operator-policy-history--9-december-2026).

## What the receipt actually proves

REPRO signs a canonical payload containing a pinned specification and an observed result. The verifier recomputes the digest and checks the Ed25519 signature against the operator-published key. For the two published receipts, the explorer also reads the real HCS message and transaction through the Hedera testnet mirror and checks that the committed hash matches.

| Check | Meaning | Current result for the two published receipts |
|---|---|---|
| Integrity | Payload has not changed since the operator signed it | `VALID` |
| Signer identity | Key matches REPRO's published operator key | `MATCHED` |
| Chain commitment | Matching HCS message and transaction are confirmed | `CONFIRMED` |
| Reproducibility | A separate party reran the exact workload | `NOT_CHECKED` |
| Verifier independence | A distinct operator corroborated the result | `NOT_CLAIMED` |
| Customer payment | An unrelated payer bought this job | None |

This is **signed, checkable evidence**, not a mathematical proof of correctness or a security guarantee. The signed remote receipt is an operator observation of its E2B run; HCS timestamps and makes that observation tamper evident, but does not attest to the sandbox itself. The public [trust root](docs/receipt-trust-roots.json) is operator-published; historical key rotation and independently operated verification remain open.

## Verified network and execution evidence

| Evidence | Actual observation | Boundary |
|---|---|---|
| [Hedera topic creation](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752) | `SUCCESS`, `CONSENSUSCREATETOPIC`, topic `0.0.11765207`, fee `59733587` tinybar | Infrastructure spending, not customer revenue |
| [HCS message 1](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1) · [receipt JSON](evidence/owned-fixture-hcs-2026-12-07.json) | Signed owned-fixture digest confirmed | Unpaid; no independent verifier |
| [HCS message 2](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2) · [receipt JSON](evidence/remote-pass-hcs-receipt-2026-12-07.json) | Signed E2B pinned-test PASS digest confirmed | Unpaid operator run; `jobId: null` |
| [Pinned E2B PASS](evidence/e2b-pinned-pass-2026-12-07.json) · [FAIL](evidence/e2b-pinned-fail-2026-12-07.json) | Separate internet-disabled sandboxes recorded verdict, exit code, archive/output hashes, Node version and sandbox IDs | REPRO-owned public tests, not a customer job |
| [Timeout](evidence/e2b-timeout-2026-12-07.log) · [output cap](evidence/e2b-output-limit-2026-12-07.log) | Real remote negative probes failed closed | CPU, memory, disk and process pressure still need evidence |
| [ENS incident and publication](docs/ens-records.md) | Original resolver and text records for root/three subnames read from the official Sepolia ENSv2 implementation; two owner-approved endpoint writes succeeded and resolve live | No signed provider identity, paid procurement or compute endpoint |
| [Live receipt API](https://repro-fawn-mu.vercel.app/api/public-receipts) | Production lists two public artifacts; each detail API rechecks signature and HCS live | No paid-job publication pipeline |
| [Live x402 support API](https://repro-fawn-mu.vercel.app/api/x402/capabilities) | Fresh facilitator response reports Hedera testnet v2 `exact`, asset and advertised fee payer | This public API is read-only; the internal transfer below used a separate local probe |
| [Affiliated x402 transfer](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.7162784-1796824926-302043676) · [evidence JSON](evidence/x402-affiliated-transfer-2026-12-09.json) | `SUCCESS`: REPRO agent `0.0.11764517` paid its affiliated verifier `0.0.11799043` exactly 100000 tinybar; facilitator `0.0.7162784` sponsored the fee | Same-operator payment-rail test only; no customer, paid verifier response, job or revenue |
| [HCS economic event 3](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/3) · [live check](https://repro-fawn-mu.vercel.app/api/chain/affiliated-transfer) | Message and transaction commit the verified internal transfer ID and source evidence hash, with `INTERNAL_TRANSFER` classification | Audit event for the same-operator rail test; no paid-job receipt or customer revenue |

`agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth` have on-chain description and `agent-context` text records. The agent MCP and verifier web endpoint records now have successful owner-wallet transactions and live read-backs. The application refuses absent records rather than substituting a hardcoded response. The canonical Universal Resolver proxy currently reports a different registry root; the application verifies and reads the official original-hierarchy implementation. It did not change ownership or resolver pointers. Procurement-time signed identity verification remains a separate gate.

## Architecture at a glance

```mermaid
flowchart LR
  U[Developer / agent] --> W[Next.js public product]
  W --> F[Owned fixture + receipt signer]
  W --> G[Read-only GitHub admission]
  W --> E[Live ENSv2 read]
  W --> H[Hedera mirror checks]
  W --> D[(Hosted PostgreSQL: operator read)]
  O[Operator CLI] --> S[E2B isolated pinned run]
  S --> R[Signed receipt]
  R --> C[HCS topic 0.0.11765207]
  C --> H
```

Solid arrows show implemented interactions, though the operator CLI path is **not** a public paid job. The planned quote → x402 settlement → durable worker → verifier purchase → signed receipt → HCS → reconciled ledger lifecycle and its required boundaries are in [Architecture](docs/architecture.md). The [PRD](PRD.md) is the full product contract, not a description of completed features.

## Repository and development

```text
apps/web             Next.js public UI, routes and generated docs
apps/api             Local Fastify owned-fixture API and receipt CLI
packages/core        Domain rules, admission, ENS, x402, evidence, HCS, policy and treasury
infra/migrations     Hosted PostgreSQL schema, balanced journal, fenced leases and provider replay claims
scripts              Read-only probes, E2B operator run, migrations and evidence tools
evidence             Published operator observations, signed receipts and negative probes
docs                 Architecture, deployment, security-linked evidence and sponsor status
```

Requires Node.js 22+, pnpm 12 and Python 3. Copy [`.env.example`](.env.example) to an ignored local `.env`, then populate only the credentials needed for the action you intend to run. [Configuration](docs/configuration.md) lists required versus optional values; never put private keys or API tokens in issues, screenshots or Git.

```bash
pnpm install --frozen-lockfile
pnpm dev:web
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test:db` runs hosted PostgreSQL journal, lease, provider replay, customer quote and chain-observation scenarios; synthetic financial fixtures roll back and the real historical funding probe uses a dropped temporary schema. `pnpm check:prerequisites` reads ENS and facilitator readiness without printing secrets. `pnpm probe:x402` constructs a synthetic SDK requirement but does **not** charge anyone. `pnpm verify-receipt evidence/remote-pass-hcs-receipt-2026-12-07.json` checks an actual signed and HCS-anchored artifact. `pnpm run:pinned-e2b <reviewed-spec.json> --execute` is an operator action that creates a real E2B sandbox and can incur usage; it is deliberately separate from the public web route. [Deployment](docs/deployment.md) documents Vercel setup and server-only secrets.

`pnpm probe:hedera-payment` performs a read-only exact transfer check on historical testnet funding and rejects the real HCS topic-creation transaction as a payment. Its result is [recorded here](evidence/hedera-funding-payment-probe-2026-12-08.json). It neither calls x402 settlement nor books customer revenue.

`pnpm probe:jobs` checks the operator-only hosted job API without writing rows. It currently reports zero jobs; anonymous requests are denied and invalid cursor or unknown job IDs return explicit errors. The [Jobs view](https://repro-fawn-mu.vercel.app/jobs) uses an operator token held only in browser memory and shows actual recorded rows, never sample jobs. The [repository intake](https://repro-fawn-mu.vercel.app/repositories) can now stage a verified immutable GitHub observation with an operator token; [one REPRO revision](evidence/repository-admission-hosted-2026-12-09.json) was persisted in hosted PostgreSQL and exact replay, changed-build and immutability checks passed. Staging does not create a job, accept funds or execute source code.

## Economics, security and release gates

The intended price is calculated in one settlement asset's atomic units: `estimatedCost = compute + inference + verifier + networkFees + contingency`, then `minimumPrice = ceil(estimatedCost / (1 − targetMargin))`, bounded by customer budget, policy and reserve. The pure offer evaluator requires a valid provider signature and pinned payment target before that forecast. A separate tested signer can bind an acceptable decision to a short-lived customer quote naming the immutable spec, actual provider-offer hash, treasury recipient, price, policy version and refund rule. These are synthetic unit tests; no live customer quote is issued. Contingency is a reservation, not an incurred cost. Confirmed external customer receipts, owner funding, internal transfers, refunds, actual provider charges and infrastructure costs must be classified separately. Same-operator verifier transfers cannot be counted as external consolidated expense; testnet units are never presented as realized USD income. The current database has no job or transfer rows, so no contribution margin is claimed.

Public repository code and logs are untrusted. The public fixture uses only owned code in the web process. Public GitHub intake is metadata-only. The operator E2B runner transfers a bounded pinned archive into a sandbox, extracts and executes there with outbound internet disabled, output limits and cleanup; it does not execute repository code on the app host. Missing runtime image pinning, full resource-pressure tests and independent review keep public untrusted execution disabled. See [Security](SECURITY.md) and the [architecture trust-boundary section](docs/architecture.md#trust-boundaries-and-failure-behavior).

The next release gates are concrete: a durable signed quote bound to an admitted spec and real provider offer; x402 verify/settle with idempotent, confirmed Hedera payment; a separately deployed verifier with signed job-bound input; a fenced worker that cannot duplicate spending; automated receipt persistence/HCS anchoring and chain reconciliation; a customer-controlled payer; and live ENS endpoint/identity validation. Governed Bloxchain reserve actions remain a later, separate EVM integration. Follow [TODO.md](TODO.md), [sponsor readiness](docs/sponsor-readiness.md) and the [26-requirement status matrix](IMPLEMENTATION_STATUS.md) for evidence and blockers. No sponsor qualification or award outcome is claimed.

## Project record

REPRO is built for ETHGlobal Agentic Markets. [Submission material](docs/ethglobal-submission.md) and the [demo storyboard](video/README.md) distinguish the earlier filmed state from subsequent live work. The root [PRD v1.1](PRD.md) defines the target architecture and acceptance tests. Each shipped slice updates [implementation status](IMPLEMENTATION_STATUS.md) and [verified evidence](docs/evidence.md); an unchecked requirement stays open even when a related UI or module exists.
