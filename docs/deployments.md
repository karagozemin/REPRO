# Deployments and observed identities

On 6 December 2026, read-only Sepolia resolution through the configured public RPC returned the same resolver `0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a` for `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth`. Each had a nonempty `description` and `agent-context` text record. `agent-endpoint[web]` and `agent-endpoint[mcp]` were absent for all three. The `verifier` context states it is operated by REPRO. Registration and record transaction references have not been supplied or independently found; no purchase is permitted from these records yet.

No public application deployment, Hedera account ID, HCS topic, payment transaction, or governed account is verified. Actual chain IDs, topic/transaction IDs, explorer links, and versioned deployments will be appended only after confirmation.

## Hedera testnet — confirmed 6 December 2026

- Agent account: `0.0.11764517`. Mirror-node account lookup showed an ECDSA key matching the configured private key and a non-deleted account. Key material is not recorded here.
- HCS topic: `0.0.11765207`, created by account `0.0.11764517`. Creation transaction: `0.0.11764517@1796574225.178989752`; [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752) returned `CONSENSUSCREATETOPIC`, `SUCCESS`, entity `0.0.11765207`, consensus timestamp `1796574231.659544104`, charged fee `59733587` tinybar. No receipt commitment message has been submitted yet.

## Public web deployment — confirmed 6 December 2026

Vercel production alias: https://repro-fawn-mu.vercel.app/ (deployment `dpl_6Wr7g7f6L5atH4zse7AH75Se7keg`). Anonymous GETs to the homepage, docs, `/api/chain`, and all three ENS read endpoints returned HTTP 200. ENS `agent-endpoint[web]` has not yet been published or confirmed.
