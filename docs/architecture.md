# Architecture decisions and trust boundaries

## Current slice

The standalone policy module enforces deterministic spend limits but is not wired to durable reservations. The current API and web app can demonstrate immutable **owned fixture data**, integer-based decline, a real pass/fail assertion, and a signed receipt. This path is explicitly free and process-local. The public web signer uses a persistent Vercel Secret and publishes its operator-controlled public key; local Fastify falls back to an ephemeral key if unconfigured. A separate operator command anchored one unpaid fixture receipt to HCS, and public verification checks the mirror message and transaction. This is not automatic paid-job anchoring or independent corroboration. The API refuses `APP_MODE` values other than `fixture`, and the purchase endpoint returns 503.

## Production boundaries to implement

1. **Web/API:** admits specs and serves public receipts, but holds no payment signing key. Operator routes require server-side role authentication.
2. **PostgreSQL:** owns durable quote/job state, reservations, payment transfer uniqueness, receipts, policy versions, and an outbox. `infra/migrations/0001_core.sql` is a proposed schema; it has not been applied or tested against a database. Add a deferred balanced-journal trigger before financial use.
3. **Worker:** claims queued jobs with `FOR UPDATE SKIP LOCKED` and an expiring lease. Every settlement and provider operation has a stable ID; ambiguous responses trigger reconciliation, never blind retry.
4. **Runner:** runs only pinned source and predefined argument arrays in an ephemeral isolated environment with no network or keys. The current owned fixture in process is not this runner.
5. **Signer/payment service:** separately enforces current policy version, per-job/day limits, recipient allowlist, reserve floor and approvals; it alone can access Hedera payment credentials.
6. **Verifier:** separate deployable service with a distinct signing key and explicit affiliation. Distinct identity is not evidence of independent operation.
7. **Chains:** Hedera transfers and HCS messages are reconciled from network confirmation. ENSv2 records are resolved at runtime; a signed service challenge must bind the resolved endpoint/key before procurement. Bloxchain reserve is a separate EVM account and cannot govern Hedera funds.

## Safe enabling order

Durable storage and published signer keys → isolated runner/fetch boundary → actual ENS record and service identity check → facilitator-supported asset and x402 settlement with confirmed Hedera transfer → paid provider response and actual costs → HCS anchor and reconciled journal → public deployment and unrelated customer evidence. Each boundary remains disabled until its negative tests pass.
