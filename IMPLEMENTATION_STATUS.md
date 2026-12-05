# Implementation status — 8 December 2026

Source of truth: `PRD.md` v1.1. **No PRD acceptance criterion is fully complete.** Current work is an owned-fixture engineering slice. `PARTIAL` means code exists but the specified acceptance test or external evidence has not passed. `BLOCKED` means an external prerequisite or security gate is missing.

| ID | Status | Actual implementation evidence | Remaining acceptance blocker |
|---|---|---|---|
| FR-01 | PARTIAL | Owned fixture digest plus `packages/core/src/repository.ts` read-only GitHub API admission: exact full commit SHA, tree SHA, normalized spec hash, profile and selector; live REPRO commit inspected | Runtime image digest and durable public-repo job record absent |
| FR-02 | PARTIAL | Strict fixture schema; GitHub-only URL construction, full SHA, file/tree size caps, lockfile, symlink and submodule checks; negative tests | Hardened source fetch, dependency policy, sandbox limits and rate protection for public execution absent |
| FR-03 | PARTIAL | `packages/core/src/planner.ts` strictly validates a bounded observation plan against the admitted profile and selector; injected spending authority, network access and oversized resources fail closed in tests | No live model integration, provider descriptions or deterministic financial decision pipeline connected |
| FR-04 | PARTIAL | Integer estimate and expiry in core/API | Live signed provider offers, quote signature, actual asset and reserve absent |
| FR-05 | PARTIAL | API returns `UNPROFITABLE` for fixture budget; `app.test.ts` | Real high-cost provider request and payment policy test absent |
| FR-06 | BLOCKED | Purchase route fails closed; `packages/core/src/x402.ts` validates live Blocky402 Hedera testnet v2 `exact` support and fee payer; `packages/core/src/x402-server.ts` constructs an SDK-native requirement for a preapproved amount, and a live protocol probe passed | No customer quote or payment payload, x402 verify/settle, durable payment idempotency, or confirmed customer transaction |
| FR-07 | PARTIAL | One quote maps to one fixture job within process; `0001`–`0003` applied to hosted PostgreSQL 18; `packages/core/src/job-leases.ts` atomically claims queued/expired jobs with generation fencing and outbox events; rollback-only hosted test passed | No real paid job, provider idempotency, concurrent-worker or process-restart acceptance test |
| FR-08 | PARTIAL | Operator CLI `scripts/e2b-pinned-run.ts` admitted full GitHub SHA `727a5282bdd1b669a40f9ca5916a0f8daa532cb0`, fetched bounded archive without host extraction, executed pinned PASS/FAIL Node tests in separate internet-disabled E2B microVMs, issued an operator-signed PASS receipt, and failed closed on real remote timeout/output pressure probes | Public job orchestration, reviewed runtime image digest, CPU/memory/disk/process pressure tests and independent security review absent |
| FR-09 | PARTIAL | `packages/core/src/ens.ts` and production `/api/agents/:name` resolve the root and all three subnames through the verified original ENSv2 deployment despite the upstream proxy root change; registration and record transactions are linked in `docs/deployments.md` | Canonical proxy still points at another root; endpoint records, signed service metadata and procurement-time identity validation absent |
| FR-10 | BLOCKED | — | Agent account and paid provider input absent |
| FR-11 | NOT_STARTED | — | Provider quote/result signature and replay validation absent |
| FR-12 | PARTIAL | Fixture assertion compares expected vs actual | Multi-verifier semantic comparison and environment diff absent |
| FR-13 | NOT_STARTED | — | Alternate verifier and bounded fallback absent |
| FR-14 | PARTIAL | `packages/core/src/index.ts`: JCS digest, Ed25519 sign/verify; persistent production key stored in Vercel Secret; real remote PASS and FAIL results signed; tamper and key-mismatch tests | Public receipts still depend on the deployment operator's key claim, lack durable historical key registry and full paid receipt schema |
| FR-15 | PARTIAL | Real unpaid owned-fixture receipt hash submitted to HCS sequence 1 and real operator-run E2B PASS receipt hash to sequence 2 on topic `0.0.11765207`; mirror messages and transactions checked | Automated paid-job anchoring and minimal economic events still absent |
| FR-16 | PARTIAL | `packages/core/src/ledger.ts` classifies revenue/funding/refunds; hosted PostgreSQL journal enforces finalized, nonzero, balanced append-only batches; rollback-only integration tests passed | No mirror-node reconciliation, actual transfer postings or business margin evidence |
| FR-17 | NOT_STARTED | — | Quoted paid failure policy and real refund absent |
| FR-18 | PARTIAL | `/network` reads live mirror-node account/topic evidence; operator-only `/treasury` reads hosted PostgreSQL job, transfer, reservation, journal and outbox aggregates in one read-only repeatable-read transaction | No confirmed external transfers, chain reconciliation, per-job margin or verified liabilities; no paid job rows exist |
| FR-19 | PARTIAL | Public `/receipts` explorer and stable URLs for two published signed artifacts; signature is checked against the operator's published key and HCS message/transaction is checked live. JSON upload, CLI and session-local new fixture receipts remain available | Paid-job receipt, database-backed publication for new jobs, historical key rotation and independent reproducibility still absent |
| FR-20 | NOT_STARTED | — | MCP and paid API client absent |
| FR-21 | NOT_STARTED | — | ENS fleet management and revocation absent |
| FR-22 | PARTIAL | `packages/core/src/policy.ts` has deterministic spend and state-transition guards with boundary tests | Not connected to durable reservations, authenticated operator policy or independent signer |
| FR-23 | BLOCKED | — | Bloxchain docs, supported deployment, governed account and action tests absent |
| FR-24 | NOT_STARTED | — | Optional registry identity absent |
| FR-25 | PARTIAL | Fastify health route, redacted auth header logging and operator-only pending journal/outbox counts from hosted PostgreSQL | Structured audit log, queue metrics, alerts and chain reconciliation absent |
| FR-26 | PARTIAL | Responsive pages, documentation navigation and text status labels | Full route set and accessibility audit absent |

## Quality evidence

`pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` passed locally on 6 December 2026 (10 tests, Next.js build). Live HTTP smoke checked `/health` and `/v1/capabilities`. Tests cover fixture pinning, integer decline, pass/fail, receipt tamper, fail-closed ENS, spending boundaries, job transitions, ledger classification/replay, and HTTP workflow including disabled purchase. HCS topic creation and E2B sandbox smoke passed, but no paid chain flow or receipt anchor test passed.

## 6 December 2026 infrastructure update

`.env` was created with mode `0600`; `.env.example` carries public configuration and empty credential placeholders. Git ignore rules were verified for common secret env filenames. Live ENS reads confirmed the three supplied names and context records but found no endpoint records. `scripts/check-prerequisites.ts` reports missing credential names without printing values. Hedera SDK and E2B SDK preparation scripts compile; both Hedera HCS topic creation and an E2B sandbox smoke subsequently ran; see evidence below.

A real E2B owned-fixture sandbox smoke passed and was killed. Hedera account/key match and HCS topic creation were confirmed on testnet; these are infrastructure checks, not a paid verification job.

## Submission-first deployment slice

Next.js now exposes fixture verification and JSON receipt checking without the separate Fastify process, ENS read endpoints, live Hedera mirror evidence, operator-gated E2B smoke, and a Markdown-backed docs UI. The ENS endpoints currently fail closed because Sepolia returns the zero resolver. `vercel.json` and `.vercelignore` are prepared. The local PostgreSQL server was stopped. Production deployment and anonymous URL/API checks passed; hosted database and paid workflow remain separate gates.

Vercel production deployment `dpl_6Wr7g7f6L5atH4zse7AH75Se7keg` is READY at https://repro-fawn-mu.vercel.app/ and was checked anonymously. Deployed free fixture, live ENS read, Hedera mirror read, operator-gated E2B smoke, and docs navigation passed targeted live checks. No paid job or ENS endpoint record is claimed.

## Persistent fixture signer — 7 December 2026

An Ed25519 PKCS8 key was generated into ignored local `.env` without replacing any prior value and added to Vercel Production as a secret. The public fixture capabilities endpoint publishes its key ID and public key. Both API implementations can load the configured signer; the public verifier reports `MATCHED`, `DIFFERENT`, or `UNAVAILABLE` for key comparison separately from signature integrity. This is an operator-controlled identity, not independent verifier corroboration. Production capabilities matched `docs/receipt-trust-roots.json`; durable job records remain absent.

## First real receipt commitment — 7 December 2026

An unpaid owned-fixture PASS receipt with hash `sha256:58dd51d1af4f65c2ae69e15c53a4561d2d3cec7318bec83e21709b87ca8dfa94` was submitted to HCS topic `0.0.11765207`. Transaction `0.0.11764517-1796647348-881137178` succeeded, sequence `1`, consensus time `1796647354.437443104`. The mirror message payload and confirmed transaction were checked by `pnpm verify-receipt evidence/owned-fixture-hcs-2026-12-07.json`, returning `VALID`, `MATCHED`, `CONFIRMED`, `NOT_CHECKED`, `NOT_CLAIMED`. This is a genuine testnet commitment to an owned fixture, not payment, independent verification or a public-repository job.

Production deployment `dpl_4q4HsXBvKCYdCo6YpHdE5mew7g9R` was READY. Anonymous live API checks returned HTTP 200 for capabilities, anchored receipt verification and a fresh owned-fixture FAIL run. The anchored sample returned `VALID / MATCHED / CONFIRMED`; the fresh unanchored receipt returned `VALID / MATCHED / UNAVAILABLE`. Lint, typecheck, 12 tests and build passed before deployment.

## Read-only public repository admission

`packages/core/src/repository.ts` and `/repositories` inspect GitHub metadata at an exact full SHA. The API constructs GitHub-only URLs, checks the returned commit and tree SHA, bounded response/tree/blob sizes, lockfile, submodules and symlink targets. It returns a canonical read-only spec hash with `executionEnabled=false` and `paymentEnabled=false`. Live read of REPRO commit `803eeb7cd36520a456c518d4774718e74277e429` resolved tree `580f4e6a79fbe23cd2b4878f5a9ffe42ebed40d2` and 109 entries. This is not a runnable public-repository job: runtime image digest, constrained source fetch, sandbox profile and durable state are still absent.

## First pinned remote repository executions

Operator-only `pnpm run:pinned-e2b .local/e2b-pass-spec.json --execute` and the equivalent FAIL selector tested REPRO commit `727a5282bdd1b669a40f9ca5916a0f8daa532cb0`. GitHub archive bytes were transferred to separate E2B microVMs, extracted there with regular-file-only bounds, and executed with E2B internet access disabled. `evidence/e2b-pinned-pass-2026-12-07.json` records exit 0/PASS; `evidence/e2b-pinned-fail-2026-12-07.json` records exit 1/FAIL. Both report a denied outbound HTTP check and Node `v20.9.0`. The SDK kill path ran for each sandbox. Raw result evidence is an operator observation; signed receipts were subsequently issued as documented below. Neither is a paid job or independent verification. Public untrusted-repo execution remains disabled.

`pnpm test` additionally runs three Python extractor tests after 15 Vitest tests: regular-file extraction, traversal rejection and duplicate-path rejection. Lint, typecheck, tests and build passed after this phase. The E2B SDK throws `CommandExitError` for failing assertions; the runner now maps that exit to a delivered `FAIL` result rather than an infrastructure error.

## Signed remote execution commitment — 7 December 2026

The operator-signed PASS receipt in `evidence/remote-pass-hcs-receipt-2026-12-07.json` is bound to the actual E2B sandbox result, pinned source tree, output hash and observed Node version. Its hash `sha256:5c45b9e35717cd0ebc0d869f6cdc774e53b54cc7917506164e57b43c177f98a8` was submitted to topic `0.0.11765207` in transaction `0.0.11764517-1796660742-718699939`, sequence `2`, consensus time `1796660751.027312961`. `pnpm verify-receipt` returned `VALID / MATCHED / CONFIRMED`. The separately signed FAIL receipt is in `evidence/remote-fail-signed-receipt-2026-12-07.json`; it has no HCS anchor. Both are operator observations of REPRO-owned public test files, with `jobId: null`, no payment and no independent verifier. The signature proves what REPRO attested to; it does not independently prove the sandbox ran. Lint, typecheck, 16 Vitest tests, 3 Python extractor tests and production build passed after the HCS event extension.

Production deployment `dpl_oPk7SMTu5diX6nU79v1hTBK8T2LP` reached READY at `https://repro-fawn-mu.vercel.app/`. Anonymous checks returned 200 for the homepage, repository intake, receipt upload and status docs. Uploading the signed remote PASS receipt to `/api/fixture/verify` returned `VALID / MATCHED / CONFIRMED / NOT_CHECKED / NOT_CLAIMED`. The live repository admission endpoint accepted the pinned `727a528...` spec with `executionEnabled=false` and `paymentEnabled=false`.

## Real timeout negative probe — 7 December 2026

Commit `7130bb7f709d40a5aa38e695b9ade7d2d8cf2e4d` added a REPRO-owned test that sleeps for 60 seconds. The operator runner has a 30-second E2B command timeout. Running that pinned test remotely returned `TimeoutError` at `test-command` and exit status 1; see `evidence/e2b-timeout-2026-12-07.log`. The sandbox kill path completed before the runner emitted the failure. This is an operator log, not an independently verified sandbox destruction attestation. No receipt was issued for the timed-out run.

## Real output pressure probe — 7 December 2026

Commit `9e759fd1981666aadbcd2a173b74054b548fd5bc` added a REPRO-owned test that writes 100 KiB to stdout. The runner now aborts after 64 KiB of observed command output. A real E2B run failed closed at `test-command` with `OUTPUT_LIMIT` and exit status 1; see `evidence/e2b-output-limit-2026-12-07.log`. This is an operator log; no receipt or paid job was issued. CPU, memory, disk and process pressure controls remain unverified.

Production deployment `dpl_BGhyeDuziQKpW5MhNkdUtu9bRT7q` reached READY at `https://repro-fawn-mu.vercel.app/`. Anonymous checks returned 200 for `/docs/status` with the output limit evidence and 200 for the anchored remote receipt verification API (`VALID / MATCHED / CONFIRMED / NOT_CHECKED / NOT_CLAIMED`).

## Earlier configuration check and current ENS regression — 7 December 2026

At the first check, the ignored local `.env` had a nonempty but syntactically invalid `DATABASE_URL`; validation reported `INVALID` and `pnpm db:migrate` exited 1 without logging a connection string. The operator subsequently supplied a valid hosted URL; see the next section. Through PublicNode and Tenderly, the canonical Sepolia Universal Resolver proxy returned the zero resolver and null context for `repro.eth` and its three subnames. Production `/api/agents/:name` returned 503 for each. `check:prerequisites` now treats zero address as absent. Lint, typecheck, 19 Vitest tests, three Python extractor tests and production build passed after this phase. The cause and recovery are documented in the ENS section below.

## ENSv2 proxy regression and recovery — 7 December 2026

Read-only checks on PublicNode and Tenderly confirmed chain ID `11155111`, code at the canonical ENSv2 Universal Resolver proxy, and `isENSv2() = true`. The proxy reported root registry `0x256E2630f8d137066320Be9c5cD8fa9766E428F0`, while the [official Sepolia ENSv2 deployment](https://docs.ens.domains/learn/deployments/) and the unchanged REPRO registration use `0xb458d6a3a77919449d03e7a6903c26827c1ec43f`. [Managed proxy upgrade transaction](https://eth-sepolia.blockscout.com/tx/0x98d6d20ef5789e94d5e547740c4098c9b50f022ea6c2c309a420db8ea9735b88) was confirmed on 7 December. The official deployed Universal Resolver implementation `0x24e1d8e068620b647ca097f961a61055f4f42d72` reports the original root and returns the unchanged resolver and text records for all four names. The root owner remains `0xcE75c70859c50f108beb65845753582DE4FfC19B`, root expiry Unix `1891266864`, and all four registry resolver pointers remain `0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a`.

`packages/core/src/ens.ts` now uses the canonical proxy when it reports the official root; otherwise it checks the official implementation's root and ENSv2 marker before reading real records through it. Invalid or absent resolver/context still fails closed. `pnpm check:prerequisites` found all three subname resolvers and contexts through the verified fallback, with no web/MCP endpoint records. No ownership, resolver, registry, expiry or permission change was made, and there are no new REPRO ENS transaction hashes. Procurement remains disabled pending actual service endpoints and validation. Production deployment `dpl_DNFui2D4eud82q23iVrmeJkYjToh` reached READY; anonymous requests to `/api/agents/repro.eth` and the three subname endpoints returned 200 with the original resolver and expected description/context presence. `/agents` and `/docs/ens-records` also returned 200. The canonical proxy itself remains pointed at the other root; this is an application recovery, not an upstream proxy repair.

## Public evidence explorer — 7 December 2026

`/receipts` and `/api/public-receipts` expose only the two already published, unpaid signed artifacts in `evidence/`. The API verifies each artifact against the operator-published public key in `docs/receipt-trust-roots.json`, then checks the actual HCS message and transaction through the configured canonical Hedera testnet mirror. The receipt detail page works without a browser session, includes pinned spec/output hashes and mirror links, and keeps signature, HCS, reproducibility, independence and payment status distinct. A local live check returned `VALID / MATCHED / CONFIRMED` for both artifacts. This is not database-backed publication of arbitrary new paid jobs; no customer or verifier payment exists. On 8 December, lint, typecheck, 24 Vitest tests, 3 Python tests and production build passed after the module import correction. Vercel deployment `dpl_8Y5NHr4hqGHYTWkXJKpCFYc1qkZo` reached READY; anonymous production checks returned HTTP 200 for the list and both detail APIs, each with `VALID / MATCHED / CONFIRMED`, and for `/receipts` and a detail page.

## Hosted treasury read and x402 SDK requirement probe — 8 December 2026

The operator's hosted PostgreSQL URL was added to Vercel Production as a sensitive secret, with no value logged. `packages/core/src/treasury.ts` reads job, transfer, reservation, finalized/pending journal and pending outbox counts in a repeatable-read, read-only transaction. A local route smoke returned 403 without the operator token and 200 with it, reading zero job, transfer, reservation, journal and pending outbox rows; chain reconciliation reported `NOT_IMPLEMENTED`. The operator-only `/api/treasury/summary` and `/treasury` expose only real database aggregates and fail closed when credentials or database are unavailable. No revenue or profit is inferred from an account balance or testnet funding. After this phase, lint, typecheck, 24 Vitest tests, 3 Python tests, the rollback-only hosted journal and lease tests, and production build passed.

After consulting the official [Blocky402 API reference](https://blocky402.com/docs/api-reference/) and SDK documentation, `pnpm probe:x402` used `@x402/core` and `@x402/hedera` version 2.33.0 against the live testnet facilitator. The SDK built a v2 Hedera `exact` requirement for a clearly synthetic 100000-tinybar protocol probe, with a fee payer derived from fresh `/supported` data. This is not a customer quote, accepted payment, `/verify` result or `/settle` result. The actual payment and economic lifecycle remain blocked.

## Hosted PostgreSQL and typed planning boundary — 7 December 2026

The operator supplied a hosted `DATABASE_URL` in ignored local `.env`. A direct connection to PostgreSQL 18 succeeded; initial `schema_migrations` and `jobs` tables were absent. `pnpm db:migrate` applied `0001_core.sql` and `0002_balanced_journal.sql`; a second run reported both already applied with matching checksums. `pnpm test:db` ran against the hosted database inside rolled-back transactions: a balanced finalized batch was accepted, an unbalanced batch was rejected, and an append to a finalized batch was rejected. Subsequent read confirmed both migration names and zero journal batches/postings. No customer transactions or job rows were created. `packages/core/src/planner.ts` now validates a strict typed proposal against an admitted immutable profile/selector; tests reject injected `approveSpend`, altered selector, network access and excessive runtime. No model has been called and no planner is connected to spending. Lint, typecheck, 21 Vitest tests, three Python extractor tests and production build passed after implementation.

## Hosted lease and outbox gate — 7 December 2026

`0003_job_leases.sql` added a lease generation to jobs and append-only job events. `claimJob` wraps a `FOR UPDATE SKIP LOCKED` claim, generation increment, event insert and outbox insert in one transaction. Renewal requires the current worker and generation with an unexpired lease. `pnpm test:db` used a synthetic queued fixture inside a rollback transaction: first claim succeeded, immediate duplicate claim was denied, an expired lease was recovered as generation 2, the former worker could not renew, and two event/outbox entries were observed. A follow-up query found zero jobs, events, outbox records and journal batches; all three migrations were present. This tests the transition path but not two concurrent processes or external execution idempotency. No paid job was created.

## x402 facilitator discovery gate — 7 December 2026

After reading the official [Blocky402 API reference](https://blocky402.com/docs/api-reference/) and [x402 Hedera scheme specification](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_hedera.md), `packages/core/src/x402.ts` now fetches a bounded `/supported` response only from the configured testnet facilitator, requires v2 `exact` on `hedera:testnet`, and extracts a valid fee-payer account from the response. Tests reject unsupported versions, absent fee payer and substituted facilitator host. A real `pnpm check:prerequisites` read returned `hederaTestnetExactV2=true` and `feePayerPresent=true`; at that time the proxy regression still made all three ENS resolvers appear absent. No payment payload was verified or settled, no x402 customer payment was accepted and no transaction ID was fabricated.
