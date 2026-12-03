# REPRO

**Proof is the product.** REPRO is building an autonomous software verification economy. The public deployment currently exposes an honest, free owned-fixture verification slice and independently checkable infrastructure evidence. It is not yet a paid verification service.

## Public product surfaces

- `/verify`: pinned REPRO-owned arithmetic fixture, integer-unit estimate, low-budget decline, actual pass/fail assertion, signed JSON receipt. Fixture units are illustrative; no payment is accepted.
- `/receipts/verify`: checks canonical receipt hash and Ed25519 signature from an uploaded JSON file. Fixture signer keys are ephemeral and embedded, so integrity does not establish a trusted operator identity. Fixture receipts are not HCS-anchored.
- `/agents`: live Sepolia ENS resolution through viem. `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth` have observed `description` and `agent-context` records; endpoint records were absent at the last check. No provider procurement is enabled.
- `/network`: live Hedera mirror-node query for agent account `0.0.11764517`, HCS topic `0.0.11765207`, and confirmed topic-creation transaction `0.0.11764517@1796574225.178989752`. This is infrastructure evidence, not customer revenue or a receipt anchor. Operator-authenticated E2B fixed-fixture smoke is available when its deployment secrets are set.
- `/docs`: generated at build time from this repository’s Markdown, including the full [PRD](PRD.md), [implementation status](IMPLEMENTATION_STATUS.md), [verified evidence](docs/evidence.md), and [submission draft](docs/ethglobal-submission.md).

## Verified integrations

On 6 December 2026, a real Hedera testnet HCS topic creation was confirmed by the [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752), with a charged fee of `59733587` tinybar. Live Sepolia reads resolved the three ENS names and their text records. The [Blocky402 facilitator](https://api.testnet.blocky402.com/supported) advertised x402 v2 `exact` on `hedera:testnet`. A real E2B sandbox executed a fixed assertion and an outbound HTTP check received no application-level response; the sandbox was killed. These observations do not amount to a paid job, outbound verifier purchase, HCS receipt anchor, or independent corroboration.

## Run and test locally

Requires Node.js 22+ and pnpm 12. `pnpm install`, then `pnpm dev:web` for the full public frontend. `pnpm dev:api` starts the older local Fastify fixture API on `127.0.0.1:4100`. The Next.js routes do not require that separate API. Use [configuration](docs/configuration.md) for `.env` details; never commit credentials.

`pnpm lint && pnpm typecheck && pnpm test && pnpm build` is the quality gate. `pnpm check:prerequisites` performs safe, read-only ENS and facilitator checks without printing secrets. `pnpm inspect:hedera` validates the configured account key against the mirror node without exposing it. `pnpm smoke:e2b` creates and kills a real remote sandbox; it can incur provider usage. `pnpm provision:hcs --create` is transaction-capable and should not be rerun while a topic ID is configured.

## Architecture and economics

`packages/core` contains the immutable fixture schema, canonical hashing, Ed25519 receipts, integer pricing, spend policy, state transition guards, and ledger classification. `apps/web` contains the premium Next.js interface and read-only chain identity routes. `apps/api` contains the local Fastify fixture API. `infra/migrations/0001_core.sql` is an unapplied PostgreSQL schema; no hosted database or paid orchestration is active. Local PostgreSQL was stopped for submission-first deployment. See [architecture](docs/architecture.md) and [security](SECURITY.md).

Fixture prices are test units only. The intended real model is `estimatedCost = compute + inference + verifier + network fees + contingency`, and `minimumPrice = ceil(estimatedCost / (1 - targetMargin))`, subject to policy and reserve checks. Funding and same-operator transfers cannot be external customer revenue.

## Deployment and current limits

See [deployment instructions](docs/deployment.md). Hedera x402 customer settlement, an unrelated paying customer, a paid verifier input, durable public jobs, HCS receipt anchoring, ENS service endpoints and signed metadata, public repository sandbox profiles, an AI planner, and the Bloxchain governed reserve remain unimplemented or unverified. Sponsor eligibility gates remain blocked until actual transactions and workflows are evidenced. The full [PRD](PRD.md) remains the product contract; [status](IMPLEMENTATION_STATUS.md) maps all 26 functional requirements.
