# Deployments and observed identities

On 6 December 2026, read-only Sepolia resolution through the configured public RPC returned the same resolver `0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a` for `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth`. Each had a nonempty `description` and `agent-context` text record. `agent-endpoint[web]` and `agent-endpoint[mcp]` were absent for all three. The `verifier` context states it is operated by REPRO. Registration and record transaction references have not been supplied or independently found; no purchase is permitted from these records yet.

The public app, Hedera account and HCS topic below are confirmed. No customer payment transaction or governed account is verified.

## Hedera testnet — confirmed 6 December 2026

- Agent account: `0.0.11764517`. Mirror-node account lookup showed an ECDSA key matching the configured private key and a non-deleted account. Key material is not recorded here.
- HCS topic: `0.0.11765207`, created by account `0.0.11764517`. Creation transaction: `0.0.11764517@1796574225.178989752`; [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752) returned `CONSENSUSCREATETOPIC`, `SUCCESS`, entity `0.0.11765207`, consensus timestamp `1796574231.659544104`, charged fee `59733587` tinybar.

## Unpaid fixture receipt commitment — confirmed 7 December 2026

- Receipt: [`evidence/owned-fixture-hcs-2026-12-07.json`](../evidence/owned-fixture-hcs-2026-12-07.json); operator-published [public key and topic](receipt-trust-roots.json).
- Hash: `sha256:58dd51d1af4f65c2ae69e15c53a4561d2d3cec7318bec83e21709b87ca8dfa94`.
- HCS topic `0.0.11765207`, sequence `1`, consensus timestamp `1796647354.437443104`. [Mirror message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1) and [confirmed transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796647348-881137178).
- `pnpm verify-receipt evidence/owned-fixture-hcs-2026-12-07.json` returned `VALID` signature, `MATCHED` operator key and `CONFIRMED` chain reference. Reproducibility was not independently rerun, and no verifier independence or customer payment is claimed.

## Public web deployment — confirmed 6 December 2026

Vercel production alias: https://repro-fawn-mu.vercel.app/ (latest verified feature deployment `dpl_4q4HsXBvKCYdCo6YpHdE5mew7g9R`). Anonymous API checks returned 200 for fixture capabilities, anchored receipt verification and a fresh FAIL receipt. The anchored sample returned `VALID / MATCHED / CONFIRMED`; the fresh receipt returned `VALID / MATCHED / UNAVAILABLE`. Earlier anonymous checks passed for homepage, docs, `/api/chain`, and three ENS read endpoints. ENS `agent-endpoint[web]` has not yet been published or confirmed.
