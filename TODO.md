# REPRO implementation queue

Source of truth: [PRD v1.1](PRD.md). A task is complete only after its acceptance test and actual evidence are recorded in [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). This queue is ordered by dependency; it does not remove any PRD feature. No paid-job or sponsor eligibility claim follows from a completed foundation task.

## Proven foundations

- [x] Public Vercel product, repository-backed documentation, receipt explorer and responsive brand system; the supplied REPRO layered R mark is in the product and README.
- [x] Owned fixture pass/fail, canonical Ed25519 receipt, tamper check and integer-unit `UNPROFITABLE` decline.
- [x] Read-only GitHub commit/tree admission; separate operator-only E2B pinned REPRO test PASS/FAIL, timeout and output-limit probes. Public execution stays disabled.
- [x] New E2B sandboxes explicitly request private inbound traffic; real owned-fixture smoke passed with outbound internet denied. Anonymous ingress enforcement has not been probed.
- [x] Built a private E2B template with a recorded provider build ID, 1 CPU and 1024 MiB; pinned runner checks the build before execution. A real owned-repo test passed under that build. OCI image digest and pressure/security gates remain open.
- [x] Hedera testnet account and HCS topic `0.0.11765207`; two unpaid receipt digests confirmed at sequences 1 and 2, and a clearly classified same-operator x402 event at sequence 3.
- [x] Live ENSv2 reads for `repro.eth` and three subnames through the verified original hierarchy after an upstream proxy root change. Service endpoint records remain absent.
- [x] Hosted PostgreSQL migrations `0001`–`0003`, balanced-journal and fenced-lease rollback tests; operator-only treasury read. Production has no paid-job rows.
- [x] Claim gate denies synthetic unpaid, unlinked and wrong-recipient jobs; separate hosted PostgreSQL sessions demonstrated lock skipping, lease recovery and stale-worker fencing in a temporary schema. No chain-confirmed customer job exists.
- [x] Hosted migration `0006` pins one E2B sandbox-creation idempotency key and runtime build per job. A rollback test denies a second command start after lease recovery; no deployed worker or real process-restart acceptance yet.
- [x] Hosted migration `0005` binds signed customer quotes to one provider offer and immutable terms; rollback-only idempotency/reuse/mutation tests pass. Production still has zero quote rows.
- [x] Hosted migration `0004` and rollback-only replay/immutability checks for signed provider results; cryptographic quote/result negative tests. No live provider message exists.
- [x] Pure signed-offer economic evaluator binds provider payment target and forecasts atomic-unit price/margin against customer budget and spend policy. Test offers are synthetic; no live customer quote is signed.
- [x] Pure customer-quote signer/verifier binds an accepted signed offer to immutable spec, separate treasury target, price, policy, expiry and refund rule. Only synthetic test vectors exist; no production quote is issued.
- [x] Defined assertion comparator reports agreement, mismatch, missing outcomes and runtime differences on synthetic job-bound reports; it is not yet wired to a live signed verifier result.
- [x] Live Blocky402 Hedera testnet v2 `exact` support discovery and SDK compatibility. A one-shot **same-operator** 100000-tinybar x402 transfer from agent to verifier was verified, settled and confirmed on the mirror. This is not customer revenue or a paid verifier result.
- [x] Read-only Hedera mirror transfer checker matched one real testnet funding transaction and rejected actual HCS topic creation as payment; neither proves customer revenue or x402 settlement.
- [x] Operator-only `/jobs` reads actual hosted job rows with pagination and recorded event, transfer, execution and receipt references. A hosted probe observed zero jobs plus 403/400/404 negative responses; no paid-job timeline is claimed.
- [x] Operator-only `/policies` reads hosted policy history, rejects stale edits and offers an audited pause. Hosted rollback tests passed; production still has zero policy rows and no spend signer.
- [x] Created a separate Hedera testnet verifier account and local Ed25519 signer; a real operator-only E2B owned-fixture diagnostic was signed and locally checked. `SAME_OPERATOR`, unpaid and not yet ENS-published.
- [x] Pure bounded fallback chooser verifies signed alternate offers, attempt count, remaining budget and policy; six tests pass. No second live verifier or persisted attempt exists.
- [x] Official MCP SDK serves six public read/owned-fixture quote tools; a local client checked live ENS, HCS receipts and an unprofitable fixture quote. Public paid purchase/job tools remain absent.

## 1. Durable, safe job foundation — FR-01, FR-02, FR-07, FR-08, FR-14, FR-19

- [x] Persist a live GitHub commit/tree admission with immutable spec hash and pinned E2B template build in an operator-only hosted PostgreSQL row; exact replay and mutation denial passed. This is read-only staging, not a job spec or image digest.
- [ ] Bind a supported immutable repo specification to a reviewed OCI runtime image digest and a durable executable `job_specs` row. Keep execution disabled until the security gate below passes.
- [ ] Add a private, separately deployed Postgres-backed worker using the tested `FOR UPDATE SKIP LOCKED`, generation fencing, execution intent, provider idempotency key and outbox. Prove real process-restart recovery and external execution idempotency without duplicate sandbox execution. An ambiguous started command must stay blocked until its result can be recovered; never rerun it.
- [ ] Persist redacted receipt artifacts with immutable public IDs and historical signer keys. Existing two published receipts are static repository artifacts, not a general publication pipeline.
- [ ] Establish a hardened E2B profile: reviewed image digest, bounded dependency fetch, CPU/memory/disk/process pressure tests, no host secrets or mounts, and a security review. Only then admit public untrusted-repository execution.

## 2. Economic entry and settlement — FR-03 through FR-06, FR-16 through FR-18, FR-22

- [ ] Obtain a fresh signed provider offer and validate expiry, key, capability, affiliation and settlement asset; connect the typed planner to a model without giving it spend authority.
- [ ] Connect the tested customer-quote signer and durable insert to a live provider offer, dedicated production signing key and atomic reservation. Demonstrate a real high-cost decline before any payment.
- [ ] Implement public x402 v2 payment-required, verify and settle with durable idempotency. The one-shot internal rail probe is confirmed, but is not a purchase endpoint. Match a confirmed Hedera transfer to one unrelated customer, one quote and one job before queuing. Query ambiguous settlement before retry; never re-charge polling.
- [x] Connect the strict native HBAR mirror checker to an immutable PostgreSQL observation and require it for claim/intent admission. Live testnet funding was reconciled only in a temporary schema; synthetic payment observations in rollback tests are not production chain evidence.
- [ ] Deploy payment ingestion/reconciliation after actual x402 settlement, then prove a genuine independently controlled customer payment, immutable quote/job binding and payer control. Keep funding and builder-controlled transfers outside external revenue.
- [ ] Enforce per-job/day caps, allowed recipient/asset/network, reserve floor, pause and approval threshold at an independent signing boundary; atomically reserve funds in PostgreSQL.
- [ ] Reconcile actual inbound transfers, refunds, outbound purchases, chain fees and externally funded compute costs. Separate testnet funding, same-operator transfers and external customer receipts. Add a per-asset ledger and per-job margin only when those records exist.
- [ ] Implement quoted failure/refund policy and an actual once-only refund path with original-payment linkage.

## 3. Verifier network and proof delivery — FR-09 through FR-15, FR-20, FR-21

- [x] Owner MetaMask wallet approved verifier web and agent MCP endpoint records; both Sepolia receipts succeeded, emitted original-resolver text updates, and live read-backs matched. Transaction hashes are in `evidence/ens-endpoint-publication-2026-12-09.json`. Compute remains unset.
- [x] Deploy a separately keyed, explicitly affiliated verifier **diagnostic** project; production operator-only E2B observation and signature check passed with payment `NOT_APPLICABLE`.
- [ ] Add live signed job-bound quotes/results and an actual paid input. Bind its live ENS key and endpoint to the tested validator and commit replay claims with the accepting job transition.
- [ ] Feed the tested semantic comparator with an actual signed second result after key/job validation; use an alternate verifier only under remaining reservation and attempt limit. Label `SAME_OPERATOR` honestly.
- [ ] Persist payment/evidence references, sign the full paid-job receipt, submit a minimal HCS commitment idempotently and confirm message plus transaction before showing `CONFIRMED`.
- [ ] Extend the deployed read-only MCP endpoint and typed client with durable job and x402 purchase operations after the public paid workflow is safe; complete a genuine customer job through MCP. Current tools expose live ENS/receipt reads and a non-payable fixture quote only.
- [ ] Exercise ENS record update/revocation and historical resolution/key pinning without changing existing ownership or weakening fail-closed behavior.

## 4. Product, observability and governance — FR-18, FR-23 through FR-26

- [ ] Extend the operator `/jobs` recorded-event view into a complete paid-job timeline once real state transitions exist; add actual explorer links and complete keyboard/assistive-technology review.
- [ ] Add structured redacted audit events, queue health, failure classes and chain reconciliation alerts. Review mobile and assistive-technology behavior.
- [ ] Verify current official Bloxchain network/contract/SDK support, then implement a **separate EVM reserve** with actual allowed and rejected governed-account actions. Document roles, policy, explorer evidence and feedback before selecting that sponsor.
- [ ] Evaluate optional ERC-8004/HCS-14 identity only against official deployed standards and actual resolution evidence.

## External acceptance dependencies

- [ ] An unrelated customer with an independently controlled payer account orders a genuine supported job and consents to publishing the needed evidence. Builder-controlled test payments never qualify as customer revenue.
- [ ] A real verifier or metered input is available at a live, signed and validated endpoint; independently operated service requires a distinct trust boundary, not merely another ENS name.
- [x] The operator approved the verifier web and agent MCP records through the owner wallet; both actual transactions and resolved values are recorded. Procurement-time key binding and future revocation remain separate gates.
- [ ] Any production model, artifact storage and Bloxchain credentials must be configured server-side before their corresponding features are enabled.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` after each implementation slice, and `pnpm test:db` for database changes. Record actual deployment, transaction and acceptance evidence in [docs/evidence.md](docs/evidence.md); then update the requirement matrix. The [architecture](docs/architecture.md) explains why each gate exists.
