# REPRO architecture

**Proof is the product.** This document describes the running system as of 9 December 2026 and the boundaries required to reach the full [PRD v1.1](../PRD.md). A diagram arrow means a real implemented call only when the diagram labels it **Current**. Planned paths are shown separately. The [requirement matrix](../IMPLEMENTATION_STATUS.md) is the status authority; the [evidence register](evidence.md) links observed transactions and runs.

## The unit of value

REPRO's intended product is an evidence receipt for a statement of the form: “At immutable commit **C**, under execution profile **P**, selector **S** produced outcome **O**.” A portable receipt binds specification, observation, digest, signer, and optional confirmed chain commitment. The recipient can check integrity without trusting a dashboard session. The verdict and the service-delivery state are separate: a FAIL can be the correct delivered outcome.

Current public evidence covers REPRO-owned fixture runs and two already published operator receipts. A separate one-shot x402 probe also settled a same-operator Hedera testnet transfer from the REPRO agent to its affiliated verifier. The economic lifecycle is still incomplete: there is no unrelated customer payment, purchased verifier output, or completed paid job. A signature authenticates the operator's claim; HCS confirms a commitment to that claim. Neither independently establishes the truth of the underlying execution.

## Current deployed and operator architecture

```mermaid
flowchart LR
  subgraph Browser[Public browser / API client]
    UI[Verify, proofs, agents, network, docs]
    Agent[MCP client]
  end
  subgraph Vercel[Next.js on Vercel]
    Fixture[Owned arithmetic fixture]
    Signer[Ed25519 receipt signer]
    Intake[Read-only GitHub admission]
    Stage[Operator-only immutable staging]
    Explorer[Public receipt verifier]
    MCP[Stateless public MCP read tools]
    Ops[Operator-gated E2B / jobs / treasury / policies]
  end
  subgraph External[External systems]
    GitHub[GitHub commit and tree API]
    ENS[Sepolia ENSv2]
    Mirror[Hedera testnet mirror]
    DB[(Hosted PostgreSQL)]
    E2B[E2B microVM]
  end
  UI --> Fixture --> Signer
  Agent --> MCP --> Explorer
  MCP --> ENS
  UI --> Intake --> GitHub
  Intake --> Stage --> DB
  UI --> Explorer --> Mirror
  UI --> ENS
  UI --> Mirror
  UI --> Ops --> DB
  Ops --> E2B
  Operator[Separate operator CLI] --> E2B
  Operator --> HCS[HCS topic 0.0.11765207]
  Operator --> X402[Blocky402 one-shot internal rail probe]
  X402 --> Mirror
  X402 -. confirmed event .-> HCS
  HCS --> Mirror
```

The deployed Next.js app serves the public interface, signed **free fixture** runs, receipt upload verification, the two stable public proof pages, live ENS reads, live Hedera mirror reads, live x402 facilitator support discovery, read-only GitHub admission, and operator-authenticated jobs, treasury and E2B smoke endpoints. An operator-only staging route persists a newly checked GitHub commit/tree/spec hash and pinned E2B build ID to an immutable hosted PostgreSQL row; it never queues execution, creates a payable quote or accepts a payment. One real REPRO commit was staged and replay-tested. The build ID is not an OCI image digest. A stateless MCP interface exposes only public reads and an explicitly non-payable fixture quote; its purchase/job tools are absent. `apps/api` is a local Fastify fixture API and receipt CLI, not a separate production service. The pinned GitHub archive runner and HCS submitter are operator CLI paths, not public purchase endpoints. The public fixture path does not write jobs or receipts to the database.

The one-shot x402 probe used the agent's local ECDSA key, the SDK-native Hedera `exact` requirement, facilitator verification and settlement, then a strict mirror-node check of the exact 100000-tinybar transfer and separately sponsored fee. The [confirmed transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.7162784-1796824926-302043676) is classified `SAME_OPERATOR_INTERNAL_TRANSFER` in the [evidence artifact](../evidence/x402-affiliated-transfer-2026-12-09.json). A separate HCS [sequence 3 message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/3) commits the original transaction ID and artifact digest as an `INTERNAL_TRANSFER`. The Network screen's new API reads and compares both references live, failing closed on a mismatch. The payment key never entered Vercel or E2B. This probe did not issue a quote, buy verifier output, create a job or post revenue.

The public explorer ships two committed JSON artifacts from `evidence/`. For each request it verifies the canonical digest and Ed25519 signature against the [operator-published key](receipt-trust-roots.json), then asks the canonical Hedera mirror for the actual HCS message and transaction. It returns an unavailable chain state if live verification cannot complete. New fixture runs produce downloadable, session-local receipts; they do not silently inherit the historical HCS anchors.

## Evidence lifecycle and trust

```mermaid
sequenceDiagram
  participant C as Browser or operator
  participant R as REPRO runner
  participant S as REPRO signer
  participant H as Hedera HCS
  participant V as Public verifier
  C->>R: Pinned selector or owned fixture
  R-->>S: Observed verdict, output digest, environment
  S-->>C: Canonical payload + Ed25519 signature
  Note over C,H: Two published operator receipts were separately submitted to HCS
  S->>H: Minimal receipt-hash commitment
  H-->>V: Topic message + transaction from mirror
  C->>V: Receipt JSON
  V-->>C: Integrity / key / HCS / reproducibility / independence
```

The signed payload uses RFC 8785-compatible JSON canonicalization, SHA-256, and a domain-separated Ed25519 signature. The anchor sits outside the signed payload to avoid a circular hash. The currently published receipts bind either an owned fixture or a pinned REPRO-owned public-repository test. The remote receipt includes archive/output digests, observed Node version, sandbox ID, exit code and verdict; its `jobId` is `null`, and payment references are empty. The two HCS commitments are on topic `0.0.11765207`, [sequence 1](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1) and [sequence 2](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2).

Five answers must stay distinct:

| Question | Implemented answer | What remains |
|---|---|---|
| Did the payload change? | Canonical digest and signature check | Historical key rotation registry |
| Does the key match REPRO's published operator key? | Explicit `MATCHED`, `DIFFERENT`, or `UNAVAILABLE` | Independent key provenance |
| Was this digest committed on HCS? | Live message and transaction check for published anchors | Automated paid-job anchor pipeline |
| Could another party reproduce it? | `NOT_CHECKED` | Exact environment/image pin and independent rerun |
| Did an independent verifier corroborate it? | `NOT_CLAIMED` | Distinct operator and signed, job-bound response |

## Trust boundaries and failure behavior

| Boundary | Implemented control | Fail-closed behavior / open risk |
|---|---|---|
| Browser → public server | Strict schemas for fixture and GitHub intake; server-only credentials | No arbitrary command, repo execution or payment route exposed |
| GitHub metadata → admission | Constructed `api.github.com` URLs, full SHA, bounded responses, tree/blob limits, lockfile, submodule and symlink checks | Incomplete/oversized/malformed or rate-limited trees are rejected; admission is not an execution permit |
| Operator host → untrusted source | Pinned archive held in bounded memory, then uploaded to E2B; no host extraction or execution | CPU/memory/disk/process pressure and image digest still need evidence before public jobs |
| E2B execution | Ephemeral microVM, private template/build ID checked before source upload, outbound internet disabled, private inbound traffic requested, regular-file-only extractor, selected Node test path, command timeout, 64 KiB output cap, cleanup path | Build ID is provider metadata rather than OCI image digest; ingress denial has not been independently probed, and provider isolation/teardown remain trust assumptions |
| Web → ENSv2 | viem live read; verify official Sepolia root when the canonical proxy reports a different root; require nonzero resolver/context | Missing records return unavailable; no hardcoded endpoint substitute or provider purchase |
| Web → Hedera mirror | Canonical configured testnet mirror and topic; actual message/transaction fetched for public receipts | Mirror failure reports unavailable; no stored chain state presented as fresh confirmation |
| Candidate HBAR transfer → mirror → DB | Exact live transaction, transfer index, payer/payee and tinybar amount check; optional sponsored fee rows checked separately; immutable observation stored after row recheck | Funding and same-operator payments are not revenue; no live x402 customer ingestion or deployed worker; a future worker must recheck chain before execution |
| Operator → hosted DB | Bearer auth, no-store responses, read-only repeatable-read treasury snapshot | No reconciled revenue, per-job margin or liabilities until confirmed transfers exist |
| Keys → execution | Receipt key and operator token are server-only; Hedera payment key stays out of Vercel and E2B | Separate signer service, rotation and durable policy enforcement are not built |

The ENS recovery is deliberately narrow. The official Sepolia Universal Resolver **proxy** changed its root registry after an upstream upgrade. REPRO verifies the official original-hierarchy implementation before reading the unchanged `repro.eth` records through it. The app did not alter the registry, ownership, resolver pointers or expiration. It also does not treat an ENS name as authorization to pay an address. See the [incident record](ens-records.md).

## Storage and operations

Hosted PostgreSQL 18 has migrations `0001_core.sql` through `0008_policy_history.sql` applied. The schema contains immutable specs, quotes, jobs, payments, reservations, receipts, audit/outbox events and provider-result replay claims. The balanced-journal migration adds a deferred integrity check; a finalized batch cannot receive a late posting. The lease migration adds row-locked claims, generations and fencing so a stale worker cannot renew a recovered lease. The claim query requires a quote-matched confirmed inbound transfer **and** an immutable mirror observation with the same transaction identity and amount. Two-session hosted testing demonstrated lock skipping and stale-worker fencing; its transfer/observation fixtures were synthetic. A separate temporary-schema test recorded actual testnet funding once and rejected an HCS transaction as payment. Neither proves customer revenue. An execution intent pins one E2B creation idempotency key and template build per job before any provider call. Command start is committed before invocation and cannot be repeated after an ambiguous crash; this trades availability for at-most-once command dispatch, pending a real worker and provider-level restart test. Provider claims are append-only and unique by result ID and quote ID per provider. Customer quotes are append-only, bind one provider offer once, and retain the signed payload, key, hash, payment targets and refund rule. **No production quote, paid job, provider claim or financial entry has been written.**

`/api/treasury/summary` reads a repeatable-read, read-only snapshot of job state counts; transfer groups by network, asset, classification and confirmation; reservations; finalized/pending journal batches; and pending outbox events. Amounts remain decimal strings in atomic units and never combine assets. It reports `NOT_IMPLEMENTED` for chain reconciliation. Missing database or operator credentials return an unavailable response; unauthorized access returns 403. The public `/network` page reads the Hedera account and topic directly from the mirror, without reclassifying a wallet balance as revenue.

## Planned paid-job architecture

Operator policy history now has a narrow deployed boundary: `/api/policies` reads and appends hosted `policy_versions` under operator authentication, an expected-version check rejects stale edits, and the database prevents changing or deleting revisions and their audit events. `/api/policies/pause` appends a paused revision. These records configure intended limits only; no production policy row, independent signer, balance reservation or payment authority is connected.

An affiliated verifier identity now exists as a separate Hedera testnet account `0.0.11799043` with a distinct ECDSA payment key and Ed25519 diagnostic signer. The separate `repro-verifier` Vercel project uses its own signer and operator token. Its operator-only route ran the fixed owned arithmetic in real E2B sandboxes locally and in production under the pinned template build, observed denied outbound HTTP, and returned signed PASS diagnostics checked against public capability metadata. The diagnostic schema deliberately has no customer quote or payment reference. It is not a paid provider result or independent corroboration. A verified human-facing URL is ready for an owner-approved ENSv2 web record; procurement remains disabled until on-chain read-back, a live key binding and a paid result pipeline exist.

`fallback.ts` is a deterministic decision boundary for a future second verifier: it checks fresh signed offers against the immutable spec, excludes already tried providers, enforces a maximum of three attempts, and applies both the unspent provider budget and active spending policy. It cannot send money or record an attempt. No live alternate verifier or reservation has been connected, so it is not a working fallback path.

The next diagram is the **target design, not an active payment flow**. Each transition needs a durable operation ID, an auditable decision and the negative tests described in the PRD.

```mermaid
flowchart LR
  Request[Customer immutable request] --> Admit[Risk admission]
  Admit --> Plan[Typed agent plan]
  Plan --> Quote[Signed expiring quote]
  Quote --> Pay[x402 verify and settle]
  Pay --> DB[(Durable job, transfer, reservation)]
  DB --> Worker[Fenced private worker]
  Worker --> Sandbox[Isolated primary execution]
  Worker --> Identity[Fresh ENS endpoint + signed identity]
  Identity --> Spend[Independent policy signer]
  Spend --> Verifier[Paid verifier input]
  Sandbox --> Compare[Semantic comparison]
  Verifier --> Compare
  Compare --> Receipt[Signed receipt + durable artifact]
  Receipt --> HCS[HCS commitment]
  HCS --> Ledger[Mirror reconciliation + journal]
  Ledger --> Public[Public proof and job timeline]
```

The deterministic policy must own financial decisions. A model may propose a strict typed plan but cannot sign, raise caps or pick arbitrary shell commands. The implemented pure customer-quote module rechecks a signed provider offer and the economic policy, then signs the immutable spec, offer hash, provider target, separate treasury recipient, settlement terms, price, policy version, expiry and refund rule. It has only synthetic test vectors: there is no live provider, durable quote or production quote signer. The server must verify and settle x402 before queueing, then reconcile the confirmed Hedera transfer; a 402 response alone is not payment. The worker must claim via lease and unique operation IDs, query ambiguous settlement state before retry, and fence stale workers. An outbound verifier purchase must include a real returned input, valid signature and job binding. A team-operated verifier must be labelled `SAME_OPERATOR`, not independent.

The first public untrusted-repository execution additionally requires a reviewed runtime image digest, resource-pressure controls, constrained dependency fetch, no sandbox secrets or host mounts, a private worker boundary and demonstrated recovery from failures. It must not reuse the in-process owned fixture runner. Paid receipt publication then needs durable artifact storage, historical signer keys, automated HCS submission and mirror reconciliation. A Bloxchain governed reserve, if enabled later, is a separate EVM account; it does not govern Hedera treasury funds.

## Code map and verification

| Component | Source | Current role |
|---|---|---|
| Public UI and API | `apps/web/app`, `apps/web/generated/docs.ts` | Live Next.js product, Markdown-backed docs, proof explorer and operator views |
| Fixture/evidence core | `packages/core/src/index.ts`, `hcs.ts`, `public-receipts.ts` | Canonical receipt, signature, actual HCS check |
| Repository/runner | `packages/core/src/repository.ts`, `scripts/e2b-pinned-run.ts`, `scripts/sandbox-extract.py` | Read-only admission and separate operator E2B path |
| Identity and protocol | `packages/core/src/ens.ts`, `x402.ts`, `x402-server.ts`, `/api/x402/capabilities` | Live ENS reads, facilitator discovery and SDK requirement probe; no settlement |
| Provider evidence | `packages/core/src/provider-evidence.ts`, `evidence-comparison.ts`, `infra/migrations/0004_provider_result_claims.sql` | Strict quote/result signature and binding checks, durable replay guard and defined assertion/environment comparison on synthetic reports; no live verifier yet |
| Policy and economics | `packages/core/src/policy.ts`, `policy-store.ts`, `planner.ts`, `offer-decision.ts`, `customer-quote.ts`, `customer-quote-store.ts`, `ledger.ts`, `treasury.ts` | Deterministic guards, hosted append-only operator policy history, signed-offer cost/decline decision, test-only customer quote signer/verifier and hosted rollback-only immutable storage, typed plan parser, classification and raw DB summary |
| Durable foundation | `infra/migrations/0001`–`0005`, `packages/core/src/job-leases.ts` | Applied schema, balanced journal, paid-record claim gate, fenced lease and replay logic; no deployed worker |
| Local API and CLI | `apps/api/src` | Fastify fixture flow and receipt verification CLI |

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` for the ordinary gate; `pnpm test:db` uses a configured hosted database and rolls its test transactions back. `pnpm verify-receipt evidence/remote-pass-hcs-receipt-2026-12-07.json` checks a real published anchor against the mirror. Live E2B and HCS provisioning scripts can incur provider usage or testnet fees and are opt-in. Deployment details and server-side variable requirements are in [Deployment](deployment.md); every PRD acceptance gap stays visible in [Implementation status](../IMPLEMENTATION_STATUS.md).
