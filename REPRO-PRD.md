# REPRO — Product Requirements Document

**Proof is the product.**

Version 1.1 | 6 December 2026 | Product and engineering specification | ETHGlobal Agentic Markets

**Status:** Proposed requirements, not a claim that anything has already been built, deployed, paid for, or audited. All sample amounts, names, transaction references and targets are illustrative until replaced by real evidence.

**Revision 1.1 — evidence-first hardening:** Full product scope retained. Adds external customer acquisition ownership and evidence gates, verifier affiliation and consolidated accounting rules, live ENS verification tests, explicit sponsor eligibility gates and a source-verification policy. No prize forecast or unverified historical winner statistics are used to prioritize implementation.

## 1. Executive summary

REPRO is an autonomous software verification business for developers, coding agents and engineering teams. Instead of selling an AI-generated answer, REPRO sells independently checkable evidence that a specific software behavior can be reproduced at an immutable repository revision. An agent prices jobs, accepts payment, runs an isolated verification workload, discovers and purchases additional verification services, checks their signed results, issues a portable receipt and records its actual unit economics. It declines work that violates policy or cannot be profitably completed.

**One-line pitch:** Don’t trust a coding agent’s claim that a bug is fixed. Buy reproducible evidence that the fix actually works. REPRO is an autonomous business that sells that evidence.

**Core loop:** Discover → Quote → Pay → Reproduce → Buy verification → Compare → Attest → Deliver → Reconcile → Reinvest or stop.

The word “proof” means signed, reproducible evidence with explicit trust assumptions; it does not mean a mathematical proof of program correctness, a zero-knowledge proof, or a guarantee that software is safe. A failing test may be a successfully delivered verification job.

### 1.1 Problem

- Coding agents can generate plausible claims of success without reproducible evidence.
- Developers waste time recreating environments, rerunning tests and validating third-party output.
- Traditional CI usually verifies only within a repository owner's trust boundary; external agents lack a portable verification and payment workflow.
- Agent businesses lack transparent operating costs, spending authority, independent revenue and a way to purchase inputs autonomously.

### 1.2 Solution and differentiation

REPRO is not a generic agent marketplace, another CI dashboard, a trading bot or an AI chat wrapper. Its product is a signed evidence bundle tied to a commit, execution specification and independent or explicitly affiliated verifier. Its differentiator is the combination of reproducible execution, verifier procurement, accountable agent economics and portable identity.

The product is useful even without crypto knowledge: a developer submits a repo and test profile, receives a receipt and can validate it locally. Blockchain enables payment, discoverability, tamper-evident commitments and scoped financial authority; it does not execute the tests.

### 1.3 Goals and non-goals

| Goals | Non-goals |
|---|---|
| Sell real verification jobs to unrelated users | Generate self-payments and label them external revenue |
| Execute immutable test specifications in isolation | Execute unrestricted user shell commands on an application server |
| Verify signed results, disclose who operated each verifier | Claim independence from merely having different keys or ENS names |
| Make adaptive pricing and spending decisions | LLM directly signing transactions or controlling a wallet |
| Produce publicly verifiable payment and evidence references | Put source code, private logs or credentials on a public ledger |
| Ship a production-minded modular product | Claim production readiness, audited contracts or achieved traction without evidence |

## 2. Target users and jobs to be done

| Persona | Job to be done | Success outcome |
|---|---|---|
| Individual developer | Check whether an issue reproduces at a commit | A signed pass/fail/inconclusive report plus reproducible recipe |
| Coding agent | Purchase machine-readable validation after a patch | API/MCP response, receipt and verification status without human payment clicks |
| Maintainer | Compare the same failing test before and after a change | Separate receipts linked to immutable revisions |
| Engineering team | Validate an external contributor's claim | Independent or clearly affiliated corroboration and evidence trail |
| Verifier operator | Monetize isolated execution or analysis capacity | A discoverable service with signed quotes, receipts and paid jobs |
| REPRO operator | Monitor cash runway and agent authority | Reconciled ledger, budgets, audit timeline and emergency halt |

Initial customer segment: open-source maintainers and other hackathon builders with a public repository and a deterministic test. Expand to CI providers and coding-agent platforms only after the core loop is proven.

## 3. Scope, releases and priorities

The full product is the target, not a reduced concept. Priority indicates dependency and evidence order, not deletion of features. Implement vertical slices and deploy/test continuously. The actual submission deadline is determined by the ETHGlobal dashboard; the full roadmap cannot be promised by that deadline.

| Priority | Release | Capabilities |
|---|---|---|
| P0 | Economic verification core | Immutable repo/fixture, deterministic test runner, quotes, customer payment, paid input, signed receipt, real ledger, HCS, live ENS discovery, live app, rejection of loss-making jobs |
| P1 | Complete hackathon product | AI planner, two verifier paths, adaptive pricing, retry/fallback, receipt explorer, MCP, fleet identity, dashboard, public proof page, operator policies, full integration tests |
| P2 | Governed execution and growth | Bloxchain governed verifier bond/reserve on supported EVM network, role-separated approval, optional ERC-8004/HCS-14, A2A, SDK/CLI, GitHub app, organization accounts |
| P3 | Production expansion | Private repositories, independent verifier network, sandbox orchestration at scale, disputes, enterprise policies, independently reviewed contracts, recurring usage plans |

Every capability advertised in a submission must be implemented and demonstrated. Feature flags hide unsupported functions; unfinished modules must be described as future work, not mocked as complete. Bloxchain is part of the full product scope, not a cosmetic add-on. ParticleCS is a third sponsor submission target only after every FR-23 and section 9.3 evidence gate passes; otherwise omit that sponsor from the submission without removing the module from the product roadmap.

## 4. End-to-end user journeys

### Journey A — Purchase a verification

1. Customer opens `/verify` or calls `POST /v1/quotes` with public GitHub URL, full commit SHA, allowed runtime profile and test selector.
2. REPRO validates repository access, immutable revision, workload size, risk and budget. It resolves eligible verifier identities via ENS and requests signed quotes.
3. Agent estimates compute, inference, verifier, chain fee and contingency costs. It returns a signed, expiring price quote with cost ceiling and expected margin.
4. Customer approves the quote and pays via x402 on Hedera. A payment-required response carries the exact network, asset, amount and recipient. Payment is verified and settled before work is queued; duplicate payments/jobs are prevented.
5. An isolated runner checks out the pinned commit and executes a predefined test profile. REPRO purchases a verifier input using its own Hedera account and validates the returned signature and job binding.
6. REPRO evaluates the evidence: match, mismatch, inconclusive or policy failure. A mismatch triggers bounded fallback if the remaining budget permits; otherwise the receipt discloses disagreement.
7. A signed receipt, evidence artifact hashes and payment references are persisted. REPRO anchors a minimal commitment to HCS and returns a public receipt link and downloadable JSON.
8. The ledger reconciles actual revenue and operating costs. The job detail shows the execution verdict separately from financial and delivery status.

### Journey B — A coding agent buys proof

The client resolves REPRO's ENS name and reads its agent context and MCP endpoint, obtains a quote, pays using an authorized x402 client, polls for completion and calls a receipt verification tool. No web UI is necessary. Never send payment to an unverified or stale payment target.

### Journey C — Autonomous fallback and loss prevention

A verifier is offline, sends an invalid signature or returns an incompatible environment. REPRO rejects the result and checks its remaining reservation, eligible alternate quotes and maximum retry count. It pays an alternate only when policy allows. If no viable option exists, it stops and follows the quoted refund/failure policy. A separate quote with negative projected margin is rejected before customer payment, with a machine-readable explanation.

### Journey D — Public receipt verification

Anyone with receipt JSON can recompute the canonical hash, validate signatures against the pinned public keys, check HCS anchoring and reconcile transaction references from the ledger. The verifier UI distinguishes integrity verification, chain confirmation, reproducibility and independence. It never displays a blanket “verified safe” badge.

### Journey E — On-chain governed reserve (P2)

An operator funds a governed EVM account dedicated to verifier bonds or incentive reserves. The agent can distribute a bounded, permitted verifier reward through a narrow execution rule. An unauthorized actor, target, method or excessive withdrawal is blocked or held for review by the on-chain account. This reserve is separate from the Hedera operating wallet; no cross-chain atomicity or Hedera-wide on-chain guardrail is implied.

## 5. Functional requirements and acceptance criteria

| ID | Feature | Acceptance test |
|---|---|---|
| FR-01 | Job specification | Reject mutable branches as final input; store resolved full commit SHA, runtime image digest, profile, test selector and normalized parameters |
| FR-02 | Risk admission | Reject forbidden URLs, unsupported profiles, oversized jobs, malformed selectors and unsafe execution configurations before accepting funds |
| FR-03 | AI planning | Model proposes typed verification plan and risk classification; invalid output fails closed; deterministic policy owns all financial decisions |
| FR-04 | Adaptive quote | Agent computes cost, buffer, reserve and margin using current eligible provider quotes; quote expires and is bound to job spec |
| FR-05 | Decline | A real high-cost or low-budget request receives `UNPROFITABLE` without signing a payment or queuing work |
| FR-06 | Customer payment | A real unrelated customer independently controls the payer account, orders a genuine verification job and settles payment on Hedera; confirmed transaction, delivered receipt and consented customer evidence are linked to one job; self-payments and manufactured transactions fail the qualification gate |
| FR-07 | Job orchestration | Persist state transitions and resume after process restart without double execution or payment |
| FR-08 | Primary execution | Run pinned public repo/fixture in isolated ephemeral runner; output digest, exit code, duration and environment fingerprint recorded |
| FR-09 | Provider discovery | Resolve an actual registered ENS agent name, obtain endpoint metadata and verify service identity at runtime; unavailable records fail closed |
| FR-10 | Paid input | Agent's own Hedera account purchases a real verifier, inference or compute service; confirmed payment, returned input, provider affiliation and actual operating cost linked to job; same-operator transfers are separately classified and never presented as independent customer revenue or consolidated expense |
| FR-11 | Verifier validation | Reject wrong job digest, expired quote, invalid signature, unexpected key, invalid schema and replayed response |
| FR-12 | Evidence comparison | Compare defined semantic assertions; report mismatches and environment differences explicitly, without treating raw log equality as mandatory |
| FR-13 | Fallback | Use alternate verifier only inside remaining budget and attempt limit; every attempt and cost recorded |
| FR-14 | Signed receipt | Canonical receipt verifies with published key; changing any signed field invalidates it |
| FR-15 | HCS | Confirm HCS message containing receipt hash and minimal economic events; actual topic/sequence/transaction links resolve |
| FR-16 | Accounting | Derive ledger from confirmed transfers plus separately sourced actual infrastructure costs; exclude funding and inter-account transfers from external revenue |
| FR-17 | Refunds | Deliver quoted failure/refund policy; each confirmed refund linked to original payment and reflected once in ledger |
| FR-18 | Dashboard | Show live confirmed totals, pending activity, liabilities, per-job margin, evidence state and actual links; no sample figures in live mode |
| FR-19 | Public explorer | Receipt page verifies hash/signatures and chain references without a wallet or login |
| FR-20 | Agent interfaces | MCP read/quote/job/receipt tools and API client complete a real paid job using documented workflow |
| FR-21 | Fleet identity | Operator can add/revoke verifier identities; ENS record changes resolve at runtime; historical receipts pin observed record/key |
| FR-22 | Policy management | Configurable per-job/day cap, allowed assets/networks/recipients, reserve floor, pause and approval threshold; signing service enforces independently |
| FR-23 | Governed account | If enabled, Bloxchain account on supported EVM network demonstrates confirmed allowed and rejected actions against actual account rules |
| FR-24 | Registry identity | If enabled, ERC-8004 or HCS-14 identity resolves to actual agent; ENS linkage independently checked according to applicable standard |
| FR-25 | Observability | Structured audit logs, health checks, queue metrics, failure classifications and chain reconciliation alerts; secrets never logged |
| FR-26 | Accessibility | Responsive keyboard-operable dashboard; readable contrast; status conveyed by labels, not color alone |

## 6. Product surfaces and UX

Design direction: premium, technical, restrained. Near-black/charcoal, off-white text, lime accent (#C0FA75) for successful confirmed outcomes, amber for pending, red for failure. Monospace for hashes/IDs; readable sans-serif for prose. Avoid generic AI gradients, stock illustrations, fabricated graphs and decorative animations that obscure evidence. Support mobile layouts. English is the default product language; docs may be localized.

| Route | Screen and required elements |
|---|---|
| `/` | Hero “Don't trust the claim. Reproduce it.”; concise live workflow; Start verification; View public receipt; agent discovery link; clear network label |
| `/verify` | Repo URL, commit, allowed test profile, selector, max budget, optional requested corroboration; quote breakdown; expiry; x402 wallet/client instructions; submit/track |
| `/jobs` | Filterable job history; stage, verdict, delivery, payment, margin; empty and loading states |
| `/jobs/[id]` | Timeline: admission, ENS resolution, payment, runner, verifier, signature, HCS, receipt; elapsed time; errors; actual tx links; receipt download |
| `/receipts/[id]` | Public evidence page, immutable spec, signer identity, verifier affiliation, assertions, hashes, chain confirmation, verification instructions |
| `/agents` | REPRO and providers, actual resolved ENS records, endpoint health, capabilities, affiliation, price, key fingerprints, last checked time |
| `/treasury` | Confirmed revenue, refunds, actual costs, realized contribution margin, available balance, reserved budget, startup funding, pending reconciliation; per-asset ledger and cost source labels |
| `/policies` | Operator-only spending limits, active rules, approval queue, emergency stop, optional Bloxchain account actions and explorer links |
| `/docs` | API/MCP examples, supported assets and networks, limitations, receipt schema, security model and setup |

Interaction details: show quote expiry and payment finality separately; disable duplicate submission; resumable job links; accessible status announcements; redact sensitive logs; show independent/affiliated/unknown verifier labels; explicit testnet/mainnet mode throughout. Demo fixtures must be unmistakably labelled and cannot mix with live revenue. Live mode starts at zero/empty or displays unavailable until confirmed records load; no sample KPI, synthetic chart, example transaction or fabricated history may appear. Fixture mode uses a separate data store or explicitly segregated namespace and cannot be included in public live exports. Test that a new account shows no invented balance, revenue or history and that network failure yields an unavailable state rather than mock data.

## 7. Architecture

```mermaid
flowchart TD
    C[Developer / Coding Agent] --> W[Web / API / MCP]
    W --> O[Job Orchestrator]
    O --> A[AI Planner + deterministic pricing]
    A --> E[ENS resolver + provider directory]
    O --> P[Payment and ledger service]
    P --> F[x402 facilitator / Hedera]
    O --> R[Isolated execution worker]
    O --> V[Verifier procurement client]
    V --> E
    V --> P
    V --> X[Verifier service A / B]
    R --> S[Evidence + receipt signer]
    X --> S
    S --> H[Hedera HCS commitments]
    S --> D[(Postgres + artifact store)]
    O --> D
    P --> D
    W --> D
    G[Optional EVM governed reserve] --> B[Bloxchain governed account]
    O -. bounded incentive request .-> G
```

### 7.1 Stack (proposed, pin versions after smoke testing)

- Monorepo: pnpm workspaces, TypeScript, Node.js 22 LTS-compatible runtime.
- Web: Next.js App Router, React, Tailwind CSS, accessible headless components, lightweight charts fed by API data.
- API: Fastify or Express (choose Fastify for schema validation), Zod, OpenAPI; server-side auth for operator routes.
- Database: PostgreSQL + Prisma; monetary integer base units using bigint/decimal-safe serialization; migrations and unique constraints.
- Queue: Redis/BullMQ or a durable Postgres worker; choose one, not both. Default Postgres-backed queue for fewer dependencies; worker claims jobs with transaction locks and leases.
- Runner: isolated ephemeral microVM/gVisor or dedicated sandbox provider. A local container restricted to developer-owned fixtures is a dev-only mode, not public untrusted-code isolation.
- Storage: S3-compatible private object store, expiring signed URLs, public redacted receipt JSON.
- AI: provider-agnostic structured output adapter; a paid x402 inference input is supported where configured and actually available.
- Chain: Hedera SDK, x402 v2 packages and compatible facilitator, Hedera mirror node; viem for ENS and optional EVM interactions; Bloxchain official contracts and SDK if enabled.
- Signatures: Ed25519 application receipt and verifier keys, deterministic JSON canonicalization (RFC 8785), SHA-256 digests; separate payment signing keys.
- Testing: Vitest, integration fixtures, Playwright, CI with format/lint/typecheck/tests/build; chain smoke tests opt-in with explicit credentials.

### 7.2 Repository layout

```text
repro/
  apps/
    web/                   # UI and receipt explorer
    api/                   # REST, x402 resources, operator endpoints
    worker/                # durable orchestration, reconciliation
    verifier/              # separate deployable verifier service
    mcp/                   # agent-facing tools
  packages/
    domain/                # schemas, state machine, money math
    agent/                 # planner, provider scoring, pricing
    runner/                # runtime isolation and profiles
    payments/              # Hedera/x402 adapters and idempotency
    identity/              # ENS and optional registry adapters
    evidence/              # canonicalization, signatures, receipts
    ledger/                # journal, reconciliation, accounting
    governance/            # signer policies, optional Bloxchain adapter
    sdk/                   # typed client, receipt verification
    ui/                    # shared components
  contracts/               # optional narrow verifier reserve target
  fixtures/                # owned deterministic pass/fail repos or manifests
  infra/                   # deployment and isolation manifests
  scripts/                 # setup, smoke tests, evidence export
  docs/                    # architecture, threat model, integration notes
  PRD.md
  README.md
  SECURITY.md
  FEEDBACK.md              # required if submitting Bloxchain
  .env.example
```

### 7.3 Deployment boundaries

Web/API, database, queue worker, isolated execution environment and separately operated verifier processes have distinct trust boundaries. Never mount the Docker socket, payment key, database admin secret or host files into test workloads. Deploy public frontend/API over HTTPS; worker can be private. Use health endpoints and separate environment credentials. Deployment provider selection is an engineering decision, not a product dependency.

## 8. Agent intelligence and unit economics

### 8.1 Planner

The model consumes structured job metadata, supported profiles, bounded provider descriptions and risk flags. It returns a strict typed plan: `profileId`, `assertions`, `providerRequirements`, `estimatedResources`, `riskFlags`, `confidence`, `reasonCode`. Code and logs are untrusted data; embedded instructions never change system policy. Do not expose arbitrary tools or private keys to the model. The model may recommend a route, not approve money movement.

### 8.2 Pricing algorithm

For each eligible provider, obtain signed offer, expiry, asset and max cost. Rank by capability fit, actual trust/affiliation classification, recent reliability, latency and cost. Reject providers failing hard policy before scoring. Reserve the maximum permitted downside, including bounded fallback and refund obligations.

`estimatedCost = compute + inference + verifier + networkFees + contingency`

`minimumPrice = ceil(estimatedCost / (1 - targetMargin))`

`accept = validSpec && eligibleProvider && quote <= customerMax && quote - estimatedCost >= minProfit && spendWithinPolicy && treasuryAfterReservation >= reserveFloor`

For testnet demonstration, use one supported settlement asset and integer base units. For mainnet or mixed assets, store raw amounts and explicit price source, timestamp, conversion method and denomination. Do not add HBAR and token amounts directly. No float arithmetic for money.

Illustrative only: price 0.50, primary verifier 0.12, compute/inference 0.08, fees and contingency 0.05 → estimated cost 0.25, forecast contribution 0.25 (50%). Actual ledger may differ. If customer cap is 0.15, reject before payment. A contingency is a reservation, not an incurred cost.

### 8.3 Treasury policy (example defaults, adjustable)

- Only approved networks/assets and verified recipients; no arbitrary transfers or self-modifying policies.
- Per-job and daily spend limits, max fallback attempts (default 1), quote expiry (default 5 minutes), reserve floor and maximum concurrent jobs.
- Atomic reservation of budget before external spend; signer revalidates policy and reservation against current database state.
- Operator approval above threshold; expired approvals rejected. Pause stops new work and spending; previously paid jobs are reconciled/refunded according to policy.
- Agent may adapt future quote prices, provider choice and concurrency based on cost history; cannot raise its own limits or bypass approvals.

### 8.4 Accounting and profitability

Track double-entry journal or balanced append-only journal events with transaction uniqueness and reconciliation. Separate confirmed, pending and failed transfers. Classify external customer receipts, owner funding, internal transfers, refunds, verifier costs, inference, compute, chain fees and other operating costs. Record operator-funded API costs even if not paid from agent wallet; label them as subsidies/externally funded costs. A controlled verifier's payment is agent expenditure but not necessarily an external business cost at consolidated operator level; disclose ownership and show agent-level vs consolidated economics separately.

`netRevenue = externalCustomerRevenue - refunds`

`realizedContribution = netRevenue - actualDirectCosts`

`margin = realizedContribution / netRevenue` only when netRevenue > 0.

`availableFunds = confirmedBalance - reservations - obligations` (per asset).

Do not count initial top-ups, faucet credits, affiliated payer transfers or payment retries as external sales. Do not present testnet units as realized USD income. Display actual fee funding assumptions; distinguish contribution margin from net business profit after overhead. Include unpaid costs and refunds in reconciliation. Public claims require chain evidence and appropriate customer consent.

## 9. Sponsor integrations — implementation and evidence

### 9.1 Hedera — Most Profitable Agent (primary)

Official category pool $7,000, first prize $4,000. A distinct agent account must receive payment for actual work from someone other than the builder and pay for at least one input. The public repo, economic model, on-chain revenue/cost evidence and demo of earning/spending are mandatory. Mainnet revenue, other teams as customers, HCS accounting, discovery and registry identity are bonus opportunities, not accomplished claims.

Implementation:

1. Provision distinct agent treasury and customer-controlled wallets. Record account/operator affiliation privately, expose only consented evidence. Never supply a customer wallet controlled by the builder as a qualifying external customer.
2. Use a real x402 v2 resource server and client. For Hedera testnet, query the facilitator's `/supported` endpoint and select a supported asset and exact scheme. The current Blocky402 docs describe `@x402/hedera` and `https://api.testnet.blocky402.com`; use the documented compatible SDK versions. Pin them after a smoke test. Do not mix v1 and v2 headers/payloads.
3. Bind payment requirement to quote ID, job spec digest, network, asset, amount, recipient and expiry. Validate and settle through the facilitator; independently reconcile final transfers and transaction IDs. Return a stable job reference for retries; no repeat charges on polling.
4. Use the same payment client for outbound verifier or inference purchase. Bind outbound charge to provider offer and job; enforce signer policy before signing. Verify a real response, not just a transfer to a second account.
5. Write minimal receipt/economic commitments via HCS. Keep private data and complete operational logs off-chain. Publish confirmed HCS topic, sequence number, message hash and transaction link.
6. Reconcile using Hedera mirror node/transaction records. Export actual demo-period ledger showing each payment, expenditure, fee, funding source and refund. Testnet labels are mandatory.
7. Optionally use Hedera Agent Kit for narrowly scoped operations, with strict allowlisting. Optionally register real HCS-14 or ERC-8004 identity; show actual registration evidence, no invented identity records.

**Acceptance evidence:** account IDs, facilitator supported-network response, inbound third-party transaction ID, outbound input transaction ID, fulfilled job receipt, HCS topic/message references, reconciled ledger, short demo. The sponsor's profitable-agent category is not the Smartest DeFi Agent category; ordinary payments and treasury bookkeeping are not qualifying DeFi actions. Do not enter the latter unless a genuine autonomous DeFi action is separately implemented.

### 9.2 ENS — Best Integration of AI Agents with ENSv2 (primary)

Official pool $5,000, first prize $2,000. Registered names must resolve on Sepolia or mainnet and a functioning public live demo is mandatory. No hardcoded endpoint or name resolution as a substitute for actual ENS integration.

Implementation:

- Register an available root name using the applicable ENSv2 deployment; `repro.eth` below is an example only and may not be available. Record actual name, chain, resolver address and registration tx. Create subnames for primary and verifier services through the current ENSv2 registry architecture.
- Publish ENSIP-26 draft-compatible records: `agent-context`, `agent-endpoint[web]`, `agent-endpoint[mcp]` and optionally `agent-endpoint[a2a]`. Use documented formats, not guessed contract addresses. Agent context contains capability/profile IDs, affiliation, supported assets and links to machine-readable service metadata.
- Use the actual name's ENSv2 resolver and current official deployment configuration. Resolve records at quote/procurement time; cache with short TTL and revalidate payment destination before signing. No static endpoint fallback in live mode.
- Service metadata is signed and binds name, endpoint, signer key, capabilities, expiry and explicit payment target. Verify service identity by challenge-response against the configured/published key and pin resolution snapshot in each receipt. ENS name ownership alone is not proof of honest execution.
- Where supported and actually implemented, add ENSIP-25 registry linkage (`agent-registration[<registry>][<agentId>]` per specification), ENSIP-28 consent-proven account associations for supported EVM accounts, and ENSIP-31 payment preferences. These proposals are drafts at the date of research. Do not label native Hedera account binding as ENSIP-28 compliant unless the applicable standard and account type support it; use an explicitly named custom signed metadata field instead. Never send to a payment target inferred merely from a name string.
- Use ENSv2 fine-grained permissions to delegate permitted record edits to agent identities; keep namespace administration separate. Test update and revocation with live resolution. Do not claim the app has fine-grained permissions until tested against actual deployed contracts.

**WOW demonstration:** operator changes or revokes a verifier endpoint on-chain, agent resolves fresh metadata and automatically refuses the old provider or discovers the permitted alternative without an application code change. A verifier may be operated by the same team; label that affiliation even when it has a separate ENS name. Genuine independent corroboration requires a distinct operator/trust boundary.

**Acceptance evidence:** name registration and record txs, live application resolving names and records, evidence of service selection from resolved records, working public URL, explicit network and actual resolution outputs.

#### Live ENS acceptance protocol (mandatory for ENS submission)

1. Deploy the application to a public HTTPS URL and open it from a clean browser without local environment variables, operator credentials or cached data.
2. Resolve the actual registered name and capability/endpoint records through the live resolver. Display network, name, resolved endpoint, observed timestamp and available on-chain references. Record registration/record transactions.
3. Use the resolved endpoint to obtain a real signed provider quote and execute a verification workflow; persist the observed record and identity in its receipt.
4. Update or revoke a test provider record on-chain, wait for confirmation and re-resolve after cache invalidation/TTL. Verify that the stale endpoint cannot be used for new purchases and that the app either selects an eligible alternative or fails closed.
5. Disconnect the resolver or use an unregistered name: the live app must report the failure, not silently substitute a fixture or hardcoded value. Recheck from a clean session after recovery.
6. Publish the public URL and concise reproduction instructions in the README and submission. Store test outcomes and evidence in `docs/evidence.md`; a video is supplementary only.

### 9.3 ParticleCS / Bloxchain — governed verifier reserve (third, conditional)

Official pool $1,750, first prize $1,000. Requires current public contracts and SDK, a governed account on a supported network, live allowed and rejected on-chain actions, repository, explorer evidence, 2–4 minute demo, root `FEEDBACK.md` and submitted feedback form.

Use Bloxchain for a functional reserve funding verifier incentives or bonds on an officially supported EVM chain. Verify exact network and current official addresses from the protocol repository at build time. Prefer an official deployment over nonofficial Hedera deployment; the event explicitly warns that the latter may encounter gas limits.

- Multi-actor permissions: owner/admin manages rules, agent executes only allowed reserve operations, reviewer handles sensitive exceptions. Use the supported protocol roles and mechanisms, not assumed contract methods.
- Narrow permitted target: dedicated verifier reward/bond contract or supported token transfer mechanism. Restrict function/recipient and value through the actual account rules available in the deployed version. If a daily cap requires a separate audited/reviewed target, implement and explicitly identify that boundary; do not assert native support without verification.
- Allowed action: small approved verifier reward tied to an actual job receipt hash, under current policy.
- Rejected action: unauthorized actor, disallowed target or method, or excessive withdrawal tested through the deployed governed account. Capture actual revert/rejection evidence and explorer reference when available; if rejection occurs before broadcasting, label it accurately and produce on-chain enforcement evidence separately.
- Hold/review flow where officially supported: queue sensitive reserve operation, reviewer approves or cancels; record status and final result.
- Keep EVM reserve distinct from native Hedera x402 treasury. No claim of cross-chain enforcement, universal spending caps, trustless bridge or atomic settlement. Base Hedera signer policy remains an off-chain enforcement boundary.

**Acceptance evidence:** supported chain and account addresses, exact versions, allowed transaction, rejected action evidence, role/policy inspection, integration source paths, FEEDBACK.md and form confirmation. If any mandatory element is absent, do not select this sponsor or include its prize in expected winnings.

### 9.4 Scope, eligibility and award decision

Hedera Most Profitable Agent and ENS are the primary sponsor targets. ParticleCS is the third target only if its deployed Bloxchain integration satisfies all mandatory gates. Finalist selection is a separate outcome. Individual published first prizes are category facts, not forecasts; do not sum hypothetical awards, assign invented win probabilities, or treat subjective idea scores as judging evidence. Uniswap and Tachi are out of scope; adding arbitrary swaps or chains would dilute the product. Event rules allow existing projects but require substantive new work and accurate before/after disclosure where applicable; declare actual track and previous work honestly.

| Target | Release evidence required before selecting / claiming qualification | Failure action |
|---|---|---|
| Hedera Most Profitable Agent | Independently controlled external payer, genuine delivered job, actual outbound paid input, confirmed HashScan references, actual revenue/cost ledger, public repository and compliant demo | Mark blocked if either economic leg is absent; do not claim a profitable-agent qualification from self-payments |
| ENS | Registered resolving name on Sepolia or mainnet, functional runtime discovery, public live demo tested from a clean session, no hardcoded substitute | Mark blocked; a video or static fixture alone is insufficient |
| ParticleCS | Current public Bloxchain SDK/contracts, deployed governed account on supported network, allowed and rejected on-chain actions, explorer/evidence links, 2–4 minute demo, root FEEDBACK.md and completed builder feedback form | Do not select if any requirement fails; retain incomplete features on roadmap |
| Finalist | Working product, honest submission, evidence of technical depth, originality, practical utility and usability | Submit actual implemented scope; never represent finalist status as assured |

Use `docs/sponsor-readiness.md` with one row per gate, status (`NOT_STARTED`, `IN_PROGRESS`, `PASS`, `BLOCKED`), evidence URL/path, test command, owner and blocker. A PASS requires evidence, not a checkbox or a plan. The sponsor decides final eligibility and awards.

## 10. API and protocol specification

REST under `/v1`, JSON except protocol-specific x402 responses. IDs are UUID/ULID, amounts decimal strings in smallest units, chain references include network. All mutating endpoints use explicit idempotency keys or stable operation IDs. Return machine-readable error codes and correlation IDs; no stack traces or secrets.

| Method / route | Input / behavior |
|---|---|
| `POST /v1/quotes` | repo URL, commit, profile, selector, max budget, corroboration policy → signed quote or rejection |
| `GET /v1/quotes/:id` | immutable quote, validity, exact supported payment terms |
| `POST /v1/quotes/:id/purchase` | x402-protected purchase; verifies settlement and returns stable job ID / 202 |
| `GET /v1/jobs/:id` | authorized status, stages, receipt and payment references |
| `GET /v1/jobs/:id/events` | SSE or polling fallback, ordered redacted events |
| `GET /v1/receipts/:id` | public redacted canonical receipt plus signatures and chain references |
| `POST /v1/receipts/verify` | canonical signature/hash/anchor checks; no automatic execution |
| `GET /v1/agents/:name` | live ENS resolution and validated service metadata |
| `GET /v1/treasury/summary` | authorized confirmed vs pending ledger, reserves, economic units |
| `GET /v1/treasury/ledger` | paginated journal with actual chain evidence and funding labels |
| `GET /v1/policies` | operator policy and effective version |
| `PATCH /v1/policies` | authenticated, auditable policy changes; no agent self-escalation |
| `POST /v1/policies/pause` | privileged emergency pause |
| `POST /v1/verifier/quotes` | signed provider price, capability, expiry, job binding |
| `POST /v1/verifier/jobs/:quoteId/purchase` | x402-protected verifier execution; returns signed result/job ref |
| `GET /v1/verifier/jobs/:id` | provider job and signed evidence response |
| `GET /health` | readiness status; no sensitive details |

Quote example (illustrative; IDs, asset, and amounts are placeholders, not deployed configuration):

```json
{
  "quoteId": "quote-example",
  "specHash": "sha256:...",
  "network": "hedera:testnet",
  "assetId": "configured-supported-asset",
  "priceAtomic": "500000",
  "estimatedCostAtomic": "250000",
  "maxSpendAtomic": "300000",
  "expiresAt": "2026-12-06T16:00:00Z",
  "providerNames": ["verifier.example.eth"],
  "policyVersion": 1,
  "refundPolicy": "full refund if REPRO cannot deliver a valid receipt; a failing test is a valid result",
  "signature": "base64url:..."
}
```

Use actual x402 v2 header/payload handling from pinned SDK. A 402 response and successful `/settle` are not interchangeable. Verify on-chain reconciliation; mark payment pending when finality is unavailable. Provider settlement uses the same reliability rules. Never log payment authorization payloads if reusable or secret-bearing.

### 10.1 MCP / A2A

Publish actual MCP endpoint through ENS when deployed. Tools: `discover_provider`, `request_quote`, `purchase_verification` (requires explicit payment authority or client-supplied authorized payment), `get_job`, `get_receipt`, `verify_receipt`. Read-only tools cannot sign or spend. Return structured output, stable error codes and user-facing links. A2A agent card and task status interface optional; document exact version and implemented methods. CLI/SDK should exercise same API without bespoke bypasses.

### 10.2 Error codes

`INVALID_SPEC`, `UNSUPPORTED_PROFILE`, `REPO_NOT_ALLOWED`, `PROVIDER_UNAVAILABLE`, `INVALID_IDENTITY`, `UNPROFITABLE`, `BUDGET_EXCEEDED`, `QUOTE_EXPIRED`, `PAYMENT_REQUIRED`, `PAYMENT_PENDING`, `PAYMENT_MISMATCH`, `POLICY_DENIED`, `RUNNER_TIMEOUT`, `VERIFIER_INVALID`, `EVIDENCE_MISMATCH`, `ANCHOR_PENDING`, `REFUND_PENDING`, `RATE_LIMITED`. Each includes `retryable`, safe message and correlation ID. Never auto-retry ambiguous settlement without querying payment state.

## 11. Data model and state machine

| Entity | Core fields / constraints |
|---|---|
| Agent | id, role, actual ENS name, network, account refs, public keys, affiliation, status |
| Provider | agentId, capabilities, endpoint resolution snapshot, health, pricing, trust classification |
| JobSpec | repo URL, full SHA, image digest, profileId, selector, lockfile digest if applicable, specHash |
| Quote | id, specId, asset/network, price, cost/reserve, expiry, policy version, signer signature, provider offer refs |
| Job | id, quoteId unique, owner/ref, delivery state, verdict, payment state, reservation, timestamps |
| Execution | jobId, attempt, worker version, environment digest, exit code, assertion outputs, log digest, duration |
| ProviderAttempt | jobId, provider, offer, paymentId, resultHash, signature, status, attempt no |
| Payment | direction, kind, payer/payee, network, asset, amountAtomic, txId, confirmation state, idempotency key |
| JournalEntry | balanced postings, category, funding source, job/payment reference, asset, amount, timestamp |
| Reservation | jobId, asset, amount, status, policy version, expiresAt |
| Receipt | id, jobId, canonical digest, signed payload, signer and version, anchor status |
| HcsAnchor | topicId, sequence, consensus time, message digest, transaction ref |
| Policy | version, limits, approved recipients/assets, review threshold, pause flag, actor |
| AuditEvent | event id, actor, action, resource id, safe details digest, timestamp, correlation id |

Unique constraints: settled payment reference + transfer identity, quote purchase, provider attempt operation ID, receipt version, journal posting identity. Use DB transactions for state changes plus outbox events. Worker leases expire and recover. No destructive edits to financial audit history; corrections use reversing entries.

Job lifecycle:

```text
REQUESTED -> QUOTED | REJECTED
QUOTED -> PAYMENT_PENDING -> PAID -> QUEUED -> RUNNING
RUNNING -> VERIFYING -> ATTESTING -> DELIVERED
VERIFYING -> RETRYING -> VERIFYING (bounded)
RUNNING/VERIFYING -> FAILED -> REFUND_PENDING -> REFUNDED (where applicable)
ATTESTING -> ANCHOR_PENDING -> DELIVERED (when confirmed)
QUOTED -> EXPIRED
```

Keep `executionVerdict` (PASS, FAIL, INCONCLUSIVE, MISMATCH), `deliveryStatus`, `paymentStatus`, `anchorStatus` and `refundStatus` separate. A test failure is a legitimate report, not automatically a failed paid service. If HCS is unavailable, report pending anchor; do not display confirmation until final. Recovering workers may not re-charge an already paid provider.

## 12. Receipt and proof model

Use canonical JSON of a versioned unsigned payload (RFC 8785; decimal strings for monetary amounts), then SHA-256 and Ed25519 signatures over a domain-separated message. Publish receipt signer keys and historical key references. Sign verifier responses separately. Full receipt includes signatures and anchor reference outside the hashed payload to avoid circular references.

```json
{
  "schemaVersion": "1.0",
  "receiptId": "receipt-example",
  "jobId": "job-example",
  "spec": {
    "repository": "https://github.com/example/example",
    "commit": "<full-commit-sha>",
    "runtimeImageDigest": "sha256:...",
    "profile": "node-test-v1",
    "selector": "approved-test-id",
    "specHash": "sha256:..."
  },
  "verdict": "PASS",
  "primaryExecution": {"exitCode": 0, "assertionsHash": "sha256:...", "outputHash": "sha256:..."},
  "corroboration": [{"ensName": "verifier.example.eth", "affiliation": "SAME_OPERATOR", "resultHash": "sha256:...", "signature": "...", "keyId": "..."}],
  "payments": {"customerTx": "<actual-tx-ref>", "inputTxs": ["<actual-tx-ref>"]},
  "issuedAt": "<timestamp>",
  "signerKeyId": "..."
}
```

Receipt envelope contains `payload`, `payloadHash`, `signature`, `anchor` (network, topic, sequence, consensus time, tx reference). HCS anchors only minimal event schema/version, receipt hash, public-safe job reference, event category and optional journal commitment. No raw source, secrets, personal customer information, raw LLM prompts or private logs. If low-entropy sensitive values could be inferred from a digest, avoid publishing or use suitable salted commitments with controlled disclosure.

Verification CLI: `repro verify receipt.json` validates canonical digest, signature and pinned key, optional provider signatures and HCS digest. Return individual check outcomes (confirmed, invalid, unavailable) and an overall integrity status. Independently rerunning exact profile validates reproducibility separately; signatures show an attestation was issued, not that an untrusted signer actually ran the claimed job. Optional external attestation infrastructure is future work.

## 13. Runner and security requirements

### 13.1 Safe execution

Repository code, dependency install scripts, logs and AI inputs are hostile by default. Public jobs require hardened, ephemeral isolation (microVM/gVisor or managed sandbox with documented isolation), unprivileged runtime, no host mounts, no Docker socket, no cloud metadata access, no signing credentials, read-only base image, ephemeral scratch storage, CPU/memory/disk/process/time/output limits and disabled network during execution. Fetch public source and approved dependencies through separate constrained fetch stage; prevent private/link-local/metadata addresses, DNS rebinding, uncontrolled redirects, git submodule escapes and oversized content. Use allowlisted HTTPS hosts and pinned revisions. Profiles specify executable and argument array, not `sh -c` or concatenated commands. Do not rely on a simple regex for sandboxing. Disable automatic untrusted install hooks unless isolated and explicitly required. Arbitrary user commands and private repos remain disabled until reviewed isolation exists. If hardened execution is unavailable, expose only preapproved owned fixtures, clearly disclose this limitation.

Initial profiles: pinned Node test fixture with lockfile; optionally Python pytest fixture with pinned dependencies. Test selectors map to a predefined command/argument set. Capture raw output in private bounded storage, canonical semantic assertions, exit code and environment digest. Never execute verifier-returned code outside the sandbox.

### 13.2 Threat model

| Threat | Mitigation / negative test |
|---|---|
| Prompt injection in repository/logs | Typed model output, no direct shell/signing access, deterministic policy; malicious instructions cannot authorize tools |
| Sandbox escape / exfiltration | Hardened isolation, network denied, least privilege, no secrets; isolation configuration tests |
| Payment replay / concurrency | Idempotency, unique transfer constraints, reservations, settle status reconciliation; duplicate callback tests |
| Recipient substitution | ENS/service signature validation, quote binding, re-resolution and allowlist; altered destination rejected |
| Malicious verifier | Signed job-bound evidence, pinned key, mismatch detection, optional independent second verifier; no blanket trust claim |
| Fake profitability | Distinct classifications, actual chain references, refunds/fees/subsidies counted, no circular external revenue |
| Key compromise | Separate treasury/receipt/operator keys, secret manager, minimal account balances, key rotation and emergency pause |
| SSRF / untrusted metadata | Strict URL/network policy, safe DNS resolution, redirect restrictions, response caps |
| Unbounded spend / DoS | Per-job/day caps, queue limits, timeout, rate limiting, reserve accounting, retry ceiling |
| Receipt tampering | Canonical digest/signature, HCS commitment, verification CLI; modified field fails |
| Public data leakage | Redaction, access controls, no private data in HCS; artifact retention and deletion controls |
| EVM reserve privilege abuse | Actual Bloxchain account rule tests; no conflation of EVM and Hedera authority |

### 13.3 Operational controls

Use separate staging/testnet/mainnet configurations and databases. Mainnet disabled by default, explicit operator opt-in, small limits, tested refunds and reviewed signing flow before enabling. No automated mainnet trading. Public UI must not expose privileged operations. Protect operator routes with authenticated role checks, CSRF where applicable, rate limits and audit trail. Store secrets only server-side; never use `NEXT_PUBLIC_` for keys. No secret printing in startup scripts or screenshots. Retain raw logs for a configurable short period (e.g. 7 days), public receipt hashes may be permanent; disclose this before payment.

## 14. Testing, quality and metrics

| Layer | Required scenarios |
|---|---|
| Unit | Integer money math; rounding, margin, negative prices, quote expiry; canonical JSON; signature tamper; provider scoring; state transitions; policy boundaries |
| Integration | Payment required → settle → reconcile; duplicate payment replay; concurrent job reserve; failure/refund; restart recovery; provider quote and result verification |
| Runner | Allowed fixture pass/fail; unsupported profile; timeout; network denied; secret inaccessible; output cap; immutable revision |
| Chain smoke | Actual Hedera inbound/outbound/HCS; ENS live resolution, update/revoke; optional Bloxchain allowed/rejected actions |
| E2E | Customer purchase and receipt verification, agent decline, fallback/mismatch, dashboard reconciliation, mobile and error states |
| Security | SSRF, malformed URLs/selector, prompt injection, forged verifier signature, payment destination substitution, privilege escalation, secret scanning |

Product targets (not measured): 100% of confirmed payment entries linked to evidence; zero duplicate charges in replay suite; zero policy-bypassing spends in negative tests; 100% signature tamper detection; at least one real external paying customer for sponsor evidence; at least one real paid input; one job with recorded contribution margin; one reproducible public demo receipt. Initial performance targets: quote under 5 seconds when providers available, lightweight fixture end-to-end under 120 seconds excluding external chain/network delays; measure and report actual latency, never fake metrics. Track conversion, time-to-receipt, success rate, verifier disagreement, contribution margin, refunds, customer retention and reconciliation lag.

## 15. Implementation order (coding-agent execution contract)

1. **Foundation:** scaffold monorepo, domain schemas, Postgres migrations, CI, fixtures, env validation, minimal web/API. Keep each commit buildable.
2. **Chain feasibility:** smoke-test actual Hedera account/facilitator supported asset, inbound/outbound path, HCS topic, ENS name registration/resolution and public deployment. Parallel: contact actual external customers now, not after coding.
3. **Core runner/evidence:** deterministic fixture runner, canonical spec, signature and CLI verification; prove pass/fail and tamper cases. Restrict public execution until hardened sandbox ready.
4. **Vertical job:** quote → reserve → x402 purchase → worker → signed receipt → HCS → ledger reconciliation. Use real chain data; do not fabricate fixtures as production events.
5. **Procurement:** separate verifier service, live ENS metadata, signed quotes, outbound x402 purchase, result validation, affiliation and comparison. Connect paid inference/compute where feasible.
6. **Agent:** structured LLM planner, deterministic pricing, adaptive provider selection, bounded fallback, budget rejection and failure/refund paths.
7. **UX and interfaces:** dashboard, job timeline, receipt explorer, agent directory, policy UI, MCP/client, responsive design.
8. **Full integrations:** ENS fleet/permissions, optional HCS-14/ERC-8004, Bloxchain governed reserve, negative on-chain action, feedback documentation. Ship only if gates pass.
9. **Hardening and delivery:** run tests, real external customer job, capture exact chain links, deploy public app, produce submission and demo, publish before deadline. Later work must be clearly separated.

Coding-agent rules: read PRD first; inspect existing repository and preserve working code; never overwrite secrets; never invent SDK methods or deployment addresses; read official docs and pin working versions; never treat mock adapter as production integration; feature-flag unfinished modules; run lint/typecheck/test/build after each slice; report actual failures and next action, not fabricated success; generate `IMPLEMENTATION_STATUS.md` with per-FR status, evidence path and blockers. No dependency upgrade unrelated to a failure. Keep user-facing copy in English and comments concise.

### 15.1 Environment configuration

Example variable names only; confirm provider-specific requirements in docs. `.env.example` contains placeholders, never values.

```dotenv
APP_MODE=testnet
DATABASE_URL=
PUBLIC_APP_URL=
API_BASE_URL=
HEDERA_NETWORK=testnet
HEDERA_AGENT_ACCOUNT_ID=
HEDERA_AGENT_PRIVATE_KEY=
HEDERA_HCS_TOPIC_ID=
HEDERA_MIRROR_NODE_URL=
X402_FACILITATOR_URL=
X402_ASSET_ID=
ENS_CHAIN_ID=11155111
ENS_RPC_URL=
ENS_ROOT_NAME=
ENS_SIGNER_PRIVATE_KEY=
RECEIPT_SIGNING_PRIVATE_KEY=
VERIFIER_SIGNING_PRIVATE_KEY=
LLM_API_KEY=
SANDBOX_PROVIDER_TOKEN=
ARTIFACT_BUCKET=
BLOXCHAIN_ENABLED=false
BLOXCHAIN_CHAIN_ID=
BLOXCHAIN_RPC_URL=
BLOXCHAIN_ACCOUNT_ADDRESS=
```

Separate keys per deployed component; do not distribute full env to the runner. Set fail-closed production mode, validate configuration on boot, use least-privilege access. Store deployment manifests and transaction refs in `docs/deployments.md` (public metadata only).

## 16. Customer acquisition and business model

### 16.1 External customer acquisition — critical release dependency

Assign an acquisition owner (the founder if solo) in parallel with implementation. No specific customer is secured at the time of this PRD. Do not fabricate names, commitments, conversations or traction. Start with actual Agentic Markets participants via official builder/community channels and Hedera Discord; then approach maintainers of small public repositories with a real failing or recently fixed deterministic test. Use only permitted community outreach, no spam.

| Action | Exit criterion / target (not achieved) |
|---|---|
| Find qualified prospects | Identify up to 5–10 relevant builders/maintainers with a concrete verification need; keep a private opt-in prospect list |
| Confirm a pilot | At least one unrelated customer agrees to provide a real repo, immutable commit and supported test profile; confirm they control their own payer account |
| Onboard | Share public URL, exact testnet network/asset, faucet instructions where applicable, price quote, expected output and limitations; no reimbursement or circular transfer used to manufacture revenue |
| Deliver | Customer buys the actual job, agent buys an input, customer receives and can verify the receipt |
| Collect evidence | Record confirmed inbound/outbound transaction IDs, receipt ID, actual amounts/asset/network and consented confirmation that the customer ordered and received the service |
| Reconcile | Verify account affiliation, exclude startup funding and circular flows, export actual ledger; obtain permission before publishing customer identifying details |

Maintain a private pilot tracker with prospect, verification need, consent status, wallet-control confirmation, job ID, payment status, delivery status and blockers. A prospect or verbal commitment is not a paying customer. If no eligible external payer exists, Hedera Most Profitable Agent remains BLOCKED regardless of technical completion. Aim for a second real paying customer if feasible, not a synthetic transaction count.

### 16.2 Verifier ownership and economic integrity

Initial verifier services may be operated by the REPRO team. Deploy each as a separate service with a distinct signing key, service account and resolving ENS identity. These establish service separation, not independent ownership. Default to `SAME_OPERATOR` for team-operated services and `UNKNOWN` where ownership cannot be verified. Use `INDEPENDENT_OPERATOR` only after establishing a distinct operator/trust boundary; a separate address or name is insufficient.

- Display affiliation in provider discovery, quotes, public receipts, dashboard and README. Never call a same-team rerun independent third-party corroboration.
- Report the outbound paid verifier job as an agent-level expenditure, with the actual returned service and confirmed payment; exclude it from consolidated external operating expense if it is an internal transfer. Record actual underlying compute, inference and chain fees separately. Do not double count both the internal payment and the underlying input cost as consolidated expense.
- Prefer at least one genuinely external paid input (e.g., independently operated verifier or metered inference/compute provider) as the strongest economic evidence. An affiliated service alone must not be represented as independent procurement; its suitability for sponsor qualification remains subject to sponsor review.
- Maintain distinct external sales, internal transfers, external operating costs, subsidies, testnet activity and mainnet realized revenue categories. Never label testnet units as actual USD earnings.
- README disclosure template (adapt to actual deployment): “REPRO's initial verifier is operated by the REPRO team using a distinct service identity and account. It provides signed corroboration but not independent third-party assurance. External customer revenue excludes builder-controlled payments. Internal verifier transfers and actual external operating costs are reported separately.”

### 16.3 Outreach and ongoing business model

For hackathon proof, contact other builders and open-source maintainers with genuine test-validation needs through official event/Hedera community channels. Offer one inexpensive testnet job with clear supported fixture/profile constraints, onboarding instructions and expected receipt. Ask customer to use their own independently controlled account, not a wallet funded or controlled by the builder merely to manufacture sales. Collect consent before publishing customer identifying details. If testnet funding is necessary, disclose faucet provenance and avoid implying monetary revenue. If no external payer is secured, report that blocker and do not claim eligibility for Most Profitable Agent.

Suggested outreach (English): “Building REPRO at Agentic Markets: an agent that sells signed, reproducible test evidence. If you have a small public repo and a deterministic test, I’d love to verify a real commit using Hedera testnet payments and return a receipt you can independently check. You control your own wallet; no self-payment or fake revenue.”

Post-hackathon revenue model: per-job fees, complexity tier, paid independent corroboration, API/SDK usage and enterprise plans. Pricing depends on measured compute/provider costs, competitive alternatives and customer demand. No claim of positive product-market fit or sustained profitability until measured. Initial GTM: open-source maintainers, coding agent builders, then engineering teams. A verified result widget and GitHub check integration are natural distribution channels.

## 17. Demo, submission and judging evidence

### 17.1 Demo storyboard (target 3:30–4:00; within Hedera 5-minute limit and ParticleCS 2–4 minute limit if selected)

| Time | Action |
|---|---|
| 0:00–0:20 | Problem: AI says tests pass; show an actual reproducible claim and REPRO's product value |
| 0:20–0:55 | Real customer submits immutable commit and receives quote based on provider cost |
| 0:55–1:25 | Show real customer payment and confirmed Hedera transaction; agent starts job |
| 1:25–2:00 | Resolve actual ENS verifier name, purchase input from agent account, display signed result |
| 2:00–2:30 | Receipt: verdict, pinned SHA, signature, HCS anchor, public verification and HashScan links |
| 2:30–3:00 | Real ledger: net receipts, costs, fees, funding labels; unprofitable job rejected |
| 3:00–3:30 | Fallback/mismatch or live ENS update if implemented; optional Bloxchain allowed/rejected segment only if eligible |
| 3:30–3:50 | Show public URL, repo and concise future direction |

If jobs take longer, use real pre-recorded confirmed transactions and clearly label them as earlier recorded execution; show actual live resolution and receipt verification in deployed app. Do not simulate results as live. If Bloxchain cannot be shown adequately in the shared demo, record a separate compliant 2–4 minute sponsor demo and provide both links if dashboard allows.

### 17.2 Submission package

- Public repository with runnable setup, architecture, economic model, licenses and actual integration code paths.
- Working public demo URL; especially mandatory for ENS, no hardcoded resolution. Test anonymous access from separate browser/session.
- Demo video compliant with category duration, real evidence and limitations.
- `docs/deployments.md`: actual chain, account IDs, ENS names, HCS topic, explorer references, optional Bloxchain contract addresses and exact versions.
- `docs/evidence.md`: external customer payment (consented evidence), outbound input payment, receipt digest and anchor, ledger export, ENS resolution, optional policy action evidence.
- `SECURITY.md`: trust boundaries, key custody, isolation, on/off-chain checks, known limitations and vulnerability reporting.
- `FEEDBACK.md` + Bloxchain feedback form completion if selected; note completion in submission. Never claim completion without actual submission.
- README sections: product, architecture, actual use of sponsor tech, local setup, live demo, reproducible test, economic model, security, existing vs new work, limitations, roadmap.
- Track eligibility and participant registration checked in dashboard; select at most the permitted number of sponsors, only categories whose requirements are satisfied.

### 17.3 Definition of done / release gate

P0 is submission-ready only when there is a working public deployment, no mocked payment/ENS in the claimed live path, at least one real unrelated payer and paid input for Hedera, confirmed chain evidence, independently verifiable receipt, loss-making job rejection, reproducible setup and truthful demo. P1/P2 are complete only when their acceptance tests and actual deployment evidence exist. A failed gate is a blocker, not a green check. Award selection is outside our control.

## 18. Open decisions and known constraints

- Actual repository, available ENS name, customer, facilitator asset, sandbox provider, deployment accounts and event registration not yet verified. Resolve through smoke tests and dashboard before making external claims.
- Full product scope is intentionally ambitious; time remaining to hackathon submission may make full implementation infeasible. Do not backdate commits or misrepresent new work.
- Independent verifier operation requires real distinct operator/trust boundary; same-team service can demonstrate procurement but not external independence.
- ENS draft standards, SDKs, deployment addresses and facilitator support can change. Confirm exact live versions and configuration rather than assume.
- A signature/HCS commitment proves integrity of recorded evidence, not the truth of underlying execution or code security. Hardened public code execution is a release gate.
- Bloxchain on separate EVM chain is not a native Hedera treasury guardrail. Any cross-chain extension needs its own reviewed threat model.

## 19. Reference sources and evidence policy

For sponsor rules, the controlling source is the official event prize page and the supplied prize-page extract; implementation documentation may change and must be checked against the actual deployed version. Historical ETHGlobal projects are inspiration only unless their status, category, award amount and event statistics are supported by official showcase/event results or independently corroborated reliable evidence. Do not use unverified ACL award figures, Open Agents submission/finalist counts or earlier subjective scoring as factual support. Do not claim REPRO is the first or only such product without a defensible comparative review. Keep source URL, claim and verification status in `docs/research.md`; remove unverified claims from public pitch and submission.


Sponsor requirements: [ETHGlobal Agentic Markets prizes](https://ethglobal.com/events/agenticmarkets/prizes), [ENS category](https://ethglobal.com/events/agenticmarkets/prizes/ens). The user's supplied prize-page text is consistent with the key criteria used above.

- Hedera: [Hedera docs](https://docs.hedera.com/), [Agent Kit](https://github.com/hashgraph/hedera-agent-kit-js), [Blocky402 quickstart](https://blocky402.com/docs/quickstart/), [testnet](https://blocky402.com/docs/testnet/), [supported networks](https://blocky402.com/docs/networks/), [x402 inference reference](https://github.com/hedera-dev/x402-inference-pay-per-request-poc).
- ENS: [ENSv2 overview](https://docs.ens.domains/ensv2/overview/), [ENSIP-25](https://docs.ens.domains/ensip/25/), [ENSIP-26](https://docs.ens.domains/ensip/26/), [ENSIP-28](https://docs.ens.domains/ensip/28/), [ENSIP-31](https://docs.ens.domains/ensip/31/), [ENSIP statuses](https://docs.ens.domains/ensip/), [text records](https://docs.ens.domains/web/records/).
- ParticleCS: [developer docs](https://docs.bloxchain.app/developers), [official addresses](https://github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json), [protocol repository](https://github.com/PracticalParticle/Bloxchain-Protocol), [feedback form](https://forms.gle/DKkTisEkeEeh7nay7).
- Receipt canonicalization: [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785).

All implementation choices and acceptance criteria outside the published sponsor rules are proposed REPRO product requirements, not official sponsor requirements. The technical reference links are retained from v1.0; they are not a fresh SDK or deployment verification in this revision. No live credentials, SDK installation, actual transactions, customer acquisition or deployed code were tested as part of this PRD.
