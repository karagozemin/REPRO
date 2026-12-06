# REPRO security model

REPRO's public deployment is an evidence explorer and free **owned-fixture** verification service. It does not accept payment or execute arbitrary public repository code. These restrictions are intentional release gates, not claims that the eventual paid service is safe. The current and planned boundaries are mapped in [Architecture](docs/architecture.md), with each acceptance gap in [Implementation status](IMPLEMENTATION_STATUS.md).

## Execution boundary

The public `/verify` route runs only the fixed REPRO-owned arithmetic assertion. `/repositories` performs read-only GitHub commit/tree admission: constructed `api.github.com` URLs, full pinned SHA, bounded responses, size limits and rejection of incomplete trees, submodules and unsafe symlinks. It never downloads source for execution or queues a public job.

The separate operator-only E2B CLI fetches a bounded GitHub archive into application-host memory, uploads it to an internet-disabled E2B microVM with private inbound traffic requested, and extracts only bounded regular files **inside** the sandbox. The pinned-repository path now requires a private E2B template ID and expected build ID and rejects a changed build before source upload; the actual provider build and runtime are recorded in [deployments](docs/deployments.md). It executes a prevalidated `.node-test.mjs` selector as an argument, without shell interpolation. The observed output cap is 64 KiB; a real 100 KiB probe failed with `OUTPUT_LIMIT`, and a 60-second sleep probe failed at the 30-second command timeout. Three Python extractor tests cover ordinary extraction, traversal rejection and duplicate-path rejection. A fresh owned-fixture smoke passed after the private-ingress configuration change; anonymous ingress denial has not been independently tested. The runner takes its sandbox cleanup path, but no independent teardown attestation exists. The E2B build ID is not an OCI image digest; CPU/memory/disk/process pressure tests, constrained dependency policy and independent security review remain necessary before public untrusted execution.

No repository source, dependency script, model output, provider response or log is trusted as an instruction to the host, signer or wallet. The typed planner parser rejects authority fields, altered selectors, network access and oversized resource requests; no model currently has spending authority.

## Identity, payments and evidence

The app resolves ENSv2 records live on Sepolia. After an upstream Universal Resolver proxy root change, it verifies the official original-hierarchy implementation before reading REPRO's unchanged records. Missing resolver/context returns unavailable; no hardcoded payment destination or endpoint is substituted. ENS name ownership alone is not service authenticity, so procurement stays disabled pending a signed endpoint identity and live revalidation.

The public receipt signer uses an Ed25519 key held as a Vercel Production Secret. The published public key is in [receipt trust roots](docs/receipt-trust-roots.json). A matching signature proves only that this operator key attested to a payload. The two published receipt digests are checked against actual Hedera HCS messages and transactions; HCS establishes commitment integrity and ordering, not that a sandbox ran honestly or that a verifier was independent. New fixture receipts are not automatically anchored. Key rotation, historical trust roots and independently operated corroboration remain open.

The Hedera payment private key is local and is **not** uploaded to Vercel or E2B. The Vercel deployment has server-only operator, receipt-signing, E2B and hosted-database credentials where required; none is exposed through `NEXT_PUBLIC_`. Operator endpoints use bearer authorization and the treasury summary returns no-store responses. The local Fastify purchase route fails closed; the Blocky402 SDK probe constructs a requirement only and never verifies or settles payment. There is no customer revenue, refund or chain-reconciled financial statement to display.

## Storage and operational controls

Hosted PostgreSQL contains applied `0001`–`0005` migrations for specs, quotes, jobs, transfers, reservations, receipts, audit/outbox events, a balanced finalized journal, fenced job leases and append-only provider-result replay claims. Rollback-only tests exercise journal integrity, stale-worker rejection, quote binding and replay denial. A temporary-schema concurrency test used two separate PostgreSQL sessions, then removed its schema. Job claims now require a matching confirmed transfer **record**, but that record alone cannot establish Hedera finality or an unrelated payer; the chain reconciliation service is still missing. The production treasury API reads a repeatable-read, read-only snapshot and reports `NOT_IMPLEMENTED` for reconciliation. A deployed worker, independent payment signer, policy UI, chain reconciliation alerts and durable public receipt publication are still missing. The provider signature validator has negative tests but has not yet accepted an actual service result.

Secret-bearing `.env` files, `.local`, private keys and Vercel state are Git-ignored. Never paste keys or payment authorization payloads into issues, logs, screenshots or receipts. Public HCS messages contain only minimal receipt-hash commitments, not source code, private customer data or raw logs.

## Reporting

For a suspected vulnerability, contact the repository owner privately through the GitHub profile before publishing exploit details. No dedicated security mailbox has been configured. Include the affected route or commit, a minimal reproduction and whether any key or customer data might be involved; do not include live secrets in the report.
