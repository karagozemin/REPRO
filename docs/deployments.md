# Deployments and observed identities

On 6 December 2026, read-only Sepolia resolution through the configured public RPC returned the same resolver `0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a` for `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth`. Each had a nonempty `description` and `agent-context` text record. `agent-endpoint[web]` and `agent-endpoint[mcp]` were absent for all three. The `verifier` context states it is operated by REPRO. Registration transactions were subsequently located and are linked below; record-setting transaction references have not been independently identified. No purchase is permitted from these records yet.

On 7 December, the canonical Universal Resolver proxy returned zero for all four names because its managed proxy changed implementations in [this transaction](https://eth-sepolia.blockscout.com/tx/0x98d6d20ef5789e94d5e547740c4098c9b50f022ea6c2c309a420db8ea9735b88). The new implementation reads root `0x256E2630f8d137066320Be9c5cD8fa9766E428F0`; the [official ENSv2 Sepolia deployment](https://docs.ens.domains/learn/deployments/) used to register REPRO reads root `0xb458d6a3a77919449d03e7a6903c26827c1ec43f`. Direct registry reads show owner `0xcE75c70859c50f108beb65845753582DE4FfC19B`, an active root expiry of 6 December 2029 UTC, the original registry hierarchy, and resolver `0xaf8cB708FeeE5EEf9cB0692609060F4E296B510a` still attached to all four names. The root registration is [here](https://eth-sepolia.blockscout.com/tx/0x95fb9d3159d86b596ea50a23e6a7b4787c6b30cdaf21a263b971d4860febacaa); the [agent](https://eth-sepolia.blockscout.com/tx/0x71f26fb688f5a2d93d468ac8108c3b28199e0ef8d853e332dfc26b8c6b495aef), [verifier](https://eth-sepolia.blockscout.com/tx/0x17ad67c1eb24b48f74f3cb8565c62322e76396bb87f9946a31d379405c168ae7), and [compute](https://eth-sepolia.blockscout.com/tx/0xa571298b48f6600d7eb6cbb8427645c299b3825c4e21a9562d3ff5423861f7af) registration transactions each set that resolver. The official deployed Universal Resolver implementation returns the original `description` and `agent-context` for all three subnames through PublicNode and Tenderly; no ENS write or MetaMask approval was required. Production deployment `dpl_DNFui2D4eud82q23iVrmeJkYjToh` is READY, and anonymous GETs to `/api/agents/repro.eth`, the three subname endpoints, `/agents`, and `/docs/ens-records` returned 200. The root has a description but no agent-context, as expected for a namespace rather than an agent. The canonical proxy itself still returns zero for the names; this recovery reads the original official deployment directly.

The public app, Hedera account and HCS topic below are confirmed. No customer payment transaction or governed account is verified.

## Hedera testnet — confirmed 6 December 2026

- Agent account: `0.0.11764517`. Mirror-node account lookup showed an ECDSA key matching the configured private key and a non-deleted account. Key material is not recorded here.
- HCS topic: `0.0.11765207`, created by account `0.0.11764517`. Creation transaction: `0.0.11764517@1796574225.178989752`; [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752) returned `CONSENSUSCREATETOPIC`, `SUCCESS`, entity `0.0.11765207`, consensus timestamp `1796574231.659544104`, charged fee `59733587` tinybar.

## Unpaid fixture receipt commitment — confirmed 7 December 2026

- Receipt: [`evidence/owned-fixture-hcs-2026-12-07.json`](../evidence/owned-fixture-hcs-2026-12-07.json); operator-published [public key and topic](receipt-trust-roots.json).
- Hash: `sha256:58dd51d1af4f65c2ae69e15c53a4561d2d3cec7318bec83e21709b87ca8dfa94`.
- HCS topic `0.0.11765207`, sequence `1`, consensus timestamp `1796647354.437443104`. [Mirror message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/1) and [confirmed transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796647348-881137178).
- `pnpm verify-receipt evidence/owned-fixture-hcs-2026-12-07.json` returned `VALID` signature, `MATCHED` operator key and `CONFIRMED` chain reference. Reproducibility was not independently rerun, and no verifier independence or customer payment is claimed.

## Unpaid pinned-repository receipt commitment — confirmed 7 December 2026

- Receipt: [`evidence/remote-pass-hcs-receipt-2026-12-07.json`](../evidence/remote-pass-hcs-receipt-2026-12-07.json), for a REPRO-owned test executed in E2B at pinned public commit `727a5282bdd1b669a40f9ca5916a0f8daa532cb0`.
- HCS topic `0.0.11765207`, sequence `2`, consensus timestamp `1796660751.027312961`. [Mirror message](https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11765207/messages/2) and [confirmed transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796660742-718699939).
- Public receipt verification returns `VALID / MATCHED / CONFIRMED / NOT_CHECKED / NOT_CLAIMED`. This is an unpaid operator-run job with no independent verifier or customer settlement.

## Public web deployment — confirmed 6 December 2026

Vercel production alias: https://repro-fawn-mu.vercel.app/ (latest verified feature deployment `dpl_4q4HsXBvKCYdCo6YpHdE5mew7g9R`). Anonymous API checks returned 200 for fixture capabilities, anchored receipt verification and a fresh FAIL receipt. The anchored sample returned `VALID / MATCHED / CONFIRMED`; the fresh receipt returned `VALID / MATCHED / UNAVAILABLE`. Earlier anonymous checks passed for homepage, docs, `/api/chain`, and three ENS read endpoints. ENS `agent-endpoint[web]` has not yet been published or confirmed.

Latest confirmed production deployment before the current configuration/ENS fix: `dpl_BGhyeDuziQKpW5MhNkdUtu9bRT7q` was READY at the same alias. Anonymous `/docs/status` and signed remote receipt verification passed. Current ENS API calls return 503 because the live Sepolia resolver is the zero address. The historical 6 December successful reads do not establish current discovery.
