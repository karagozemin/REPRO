# REPRO

**Proof is the product.** Watch the [3:50 narrated demo film](REPRO-DEMO.mp4) or open the [public product](https://repro-fawn-mu.vercel.app). REPRO is building an autonomous software verification economy. The public deployment exposes a free owned-fixture flow and independently checkable infrastructure evidence. An operator-only E2B run of a pinned public repository now has a signed, HCS-anchored receipt. REPRO is not yet a paid verification service. The film's [storyboard and narration](video/README.md) state every release gate plainly.

## Judge's two-minute path

1. Open [Verify](https://repro-fawn-mu.vercel.app/verify). Choose **Expected fail**, keep the 100-unit fixture budget, calculate the estimate, then run. A FAIL is a delivered assertion result, not a failed service. Download the JSON receipt.
2. Open [Receipt check](https://repro-fawn-mu.vercel.app/receipts/verify), upload the JSON, and observe `VALID` integrity and `UNAVAILABLE` chain confirmation for an unanchored new run. Change a signed field in the JSON and upload again to see `INVALID`. For a real pinned-repository example, upload [the signed E2B PASS receipt](evidence/remote-pass-hcs-receipt-2026-12-07.json); its HCS check returns `CONFIRMED` after the updated deployment is live.
3. Enter `1` as the fixture budget and request another estimate. The API returns `UNPROFITABLE` before any payment or execution.
4. Open [Agents](https://repro-fawn-mu.vercel.app/agents) and resolve each Sepolia name. Current reads fail closed because the resolver is the zero address; the 6 December records are historical observations, not currently discoverable services. Open [Network](https://repro-fawn-mu.vercel.app/network) for a fresh Hedera mirror query and the actual HCS topic creation transaction.
5. Open [Repository intake](https://repro-fawn-mu.vercel.app/repositories) and provide a public GitHub URL plus a full 40-character commit SHA. This performs read-only admission; no repository code runs.
6. Open [Documentation](https://repro-fawn-mu.vercel.app/docs) for the PRD, requirement matrix, security model, evidence register, and sponsor gates. These pages are built from the Markdown in this repository.

The fixture route runs owned code in the Next.js server. A separate operator CLI executes a selected REPRO-owned public repository test in an E2B microVM with outbound internet disabled. The deployed product still does not accept public execution jobs.

## Public product surfaces

- `/verify`: pinned REPRO-owned arithmetic fixture, integer-unit estimate, low-budget decline, actual pass/fail assertion, signed JSON receipt. Fixture units are illustrative; no payment is accepted.
- `/receipts/verify`: checks canonical receipt hash and Ed25519 signature from an uploaded JSON file. The production signer uses one persistent key and the verifier compares it with the public key in `/api/fixture/capabilities`. `MATCHED` means the key matches this deployment's configuration, not independent assurance. Newly generated public fixture receipts are not automatically HCS-anchored; one explicitly submitted owned-fixture receipt has a confirmed HCS commitment.
- `/agents`: live Sepolia ENS resolution through viem, with a fail-closed response when records disappear. `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth` had observed `description` and `agent-context` records on 6 December; on 7 December the root and subnames returned the zero resolver and no text records through two RPC providers. No provider procurement is enabled.
- `/repositories`: read-only public GitHub admission. It pins a full commit SHA and tree SHA, rejects mutable refs, unsupported hosts, oversized or incomplete trees, submodules and unsafe symlinks, and returns a deterministic spec hash. It does not execute, charge or queue a job.
- Operator-only `pnpm run:pinned-e2b <spec.json> --execute`: downloads a bounded GitHub archive into memory and transfers it to an E2B microVM. A trusted extractor copies only regular files inside that sandbox; a selected `.node-test.mjs` runs with outbound internet disabled. Actual [PASS](evidence/e2b-pinned-pass-2026-12-07.json) and [FAIL](evidence/e2b-pinned-fail-2026-12-07.json) results exist. [Signed PASS receipt](evidence/remote-pass-hcs-receipt-2026-12-07.json) was anchored to [HCS message 2](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2); the [signed FAIL receipt](evidence/remote-fail-signed-receipt-2026-12-07.json) is unanchored. Both have `jobId: null`, no payment and no independent verifier.
- `/network`: live Hedera mirror-node query for agent account `0.0.11764517`, HCS topic `0.0.11765207`, and confirmed topic-creation transaction `0.0.11764517@1796574225.178989752`. This is infrastructure evidence, not customer revenue or a receipt anchor. Operator-authenticated E2B fixed-fixture smoke is available when its deployment secrets are set.
- `/docs`: generated at build time from this repository’s Markdown, including the full [PRD](PRD.md), [implementation status](IMPLEMENTATION_STATUS.md), [verified evidence](docs/evidence.md), and [submission draft](docs/ethglobal-submission.md).

## Verified integrations

On 6 December 2026, a real Hedera testnet HCS topic creation was confirmed by the [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752), with a charged fee of `59733587` tinybar. On 7 December, [an unpaid owned-fixture receipt](evidence/owned-fixture-hcs-2026-12-07.json) was signed and committed to [HCS message 1](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1). A real pinned-repository E2B PASS result was signed and committed to [HCS message 2](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2). Sepolia reads resolved three ENS names on 6 December, but current 7 December reads return the zero resolver and absent text records. The [Blocky402 facilitator](https://api.testnet.blocky402.com/supported) advertised x402 v2 `exact` on `hedera:testnet`. These observations do not amount to a paid job, outbound verifier purchase, paid-job HCS anchor, or independent corroboration.

| Evidence | Confirmed observation | What it does not prove |
|---|---|---|
| [Hedera mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752) | `CONSENSUSCREATETOPIC`, `SUCCESS`, topic `0.0.11765207`, fee `59733587` tinybar | No customer payment, HCS receipt anchor, or profit |
| [HCS fixture message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1) | Signed owned-fixture receipt hash confirmed at sequence 1; CLI returns `VALID`, `MATCHED`, `CONFIRMED` | No paid customer, independent verifier or actual revenue |
| [HCS remote execution message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2) | Signed operator-run E2B PASS receipt hash confirmed at sequence 2; CLI returns `VALID`, `MATCHED`, `CONFIRMED` | No paid customer, durable job, independent verifier or actual revenue |
| [Live chain API](https://repro-fawn-mu.vercel.app/api/chain) | Current testnet account balance and confirmed topic creation from the mirror node | No ledger or settled x402 job |
| [Live ENS API](https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth) | Fail-closed 503 on 7 December: zero resolver/no context; historical records documented separately | No currently usable service endpoint, signed metadata, or independent verifier |
| [Evidence register](docs/evidence.md) | Remote E2B smoke and pinned owned-repository PASS/FAIL runs; 23 Vitest and 3 Python tests passed | Public execution and third-party corroboration remain disabled |

## Run and test locally

Requires Node.js 22+, pnpm 12 and Python 3 for the archive extractor test. `pnpm install`, then `pnpm dev:web` for the full public frontend. `pnpm dev:api` starts the older local Fastify fixture API on `127.0.0.1:4100`. The Next.js routes do not require that separate API. Use [configuration](docs/configuration.md) for `.env` details; never commit credentials.

`pnpm lint && pnpm typecheck && pnpm test && pnpm build` is the quality gate; `pnpm test:db` checks the hosted journal inside rolled-back transactions. `pnpm check:prerequisites` performs safe, read-only ENS and facilitator checks without printing secrets. `pnpm inspect:hedera` validates the configured account key against the mirror node without exposing it. `pnpm smoke:e2b` creates and kills a real remote sandbox; it can incur provider usage. `pnpm provision:hcs --create` is transaction-capable and should not be rerun while a topic ID is configured.

## Architecture and economics

`packages/core` contains the immutable fixture schema, canonical hashing, Ed25519 receipts, integer pricing, typed plan validation, x402 support discovery, spend policy, state transition guards, ledger classification, and fenced worker lease logic. `apps/web` contains the premium Next.js interface and read-only chain identity routes. `apps/api` contains the local Fastify fixture API. `infra/migrations/0001`–`0003` are applied to hosted PostgreSQL 18; journal balance and lease/recovery paths passed rollback-only tests. No paid orchestration or customer records are active. Local PostgreSQL remains stopped. See [architecture](docs/architecture.md) and [security](SECURITY.md).

```mermaid
flowchart LR
  U[Developer or agent] --> Q[Specification and pricing policy]
  Q --> R[Owned fixture execution]
  R --> E[Canonical evidence and signature]
  E --> C[Download and verify JSON]
  N[Sepolia ENSv2 read] --> D[Live identity view]
  H[Hedera mirror node] --> T[Confirmed topic view]
  S[E2B isolated smoke] --> O[Operator-only result]
```

The diagram shows the deployed public flow. Paid x402 settlement, verifier procurement, durable worker orchestration and automated HCS receipt anchoring remain release gates. A separate operator script submitted one authentic owned-fixture receipt commitment to HCS for verification testing.

Fixture prices are test units only. The intended real model is `estimatedCost = compute + inference + verifier + network fees + contingency`, and `minimumPrice = ceil(estimatedCost / (1 - targetMargin))`, subject to policy and reserve checks. Funding and same-operator transfers cannot be external customer revenue.

## Deployment and current limits

See [deployment instructions](docs/deployment.md) and [ENS record URLs](docs/ens-records.md). Hedera x402 customer settlement, an unrelated paying customer, a paid verifier input, durable public jobs, automated paid-job HCS receipt anchoring, ENS service endpoints and signed metadata, public repository sandbox profiles, a model-backed AI planner, and the Bloxchain governed reserve remain unimplemented or unverified. Sponsor eligibility gates remain blocked until actual transactions and workflows are evidenced. The full [PRD](PRD.md) remains the product contract; [status](IMPLEMENTATION_STATUS.md) maps all 26 functional requirements.

### Sponsor readiness at submission time

| Target | Current status | Required next evidence |
|---|---|---|
| Hedera Most Profitable Agent | **Blocked** | Unrelated payer, real paid job, outbound paid input, confirmed transfers, reconciled costs |
| ENS agent integration | **In progress** | Publish the real web endpoint record, verify live re-resolution and update/revoke behavior, then bind a signed service identity |
| ParticleCS / Bloxchain | **Blocked** | Deployed governed account, actual allowed/rejected on-chain actions, compliant demo and feedback |

The repository, live URL and evidence pages are suitable for a truthful project submission. Sponsor qualification and awards are determined by the organizers; no eligibility or outcome is claimed here.
