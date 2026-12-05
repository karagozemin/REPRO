# ENSv2 record publication plan — updated 7 December 2026

Official ENSIP-26 permits a plain-text `agent-context` and an `agent-endpoint[web]` URL for a human-facing interface. The three REPRO subnames and root were registered in the ENSv2 Sepolia hierarchy rooted at `0xb458d6a3a77919449d03e7a6903c26827c1ec43f`. The [official ENS deployments](https://docs.ens.domains/learn/deployments/) list that root and Universal Resolver implementation `0x24e1d8e068620b647ca097f961a61055f4f42d72`.

On 7 December, the canonical Universal Resolver proxy returned zero resolvers because its managed proxy [was upgraded](https://eth-sepolia.blockscout.com/tx/0x98d6d20ef5789e94d5e547740c4098c9b50f022ea6c2c309a420db8ea9735b88) to an implementation reading a different root registry (`0x256E2630f8d137066320Be9c5cD8fa9766E428F0`). The existing REPRO registry pointers were **not** reset: direct reads of the original root hierarchy returned the same resolver for all four names. The official deployed Universal Resolver implementation resolves their original text records through both PublicNode and Tenderly. REPRO now detects the proxy root and uses that verified implementation if the proxy points elsewhere. No wallet transaction was needed or sent. This fallback is pinned to the official deployed root and implementation; it will fail closed if either no longer matches, and should be removed after the canonical proxy again targets the same root.

The public deployment has been anonymously checked at `https://repro-fawn-mu.vercel.app/`. The web endpoint below is a proposed record and remains unpublished.

| Name | Record | Candidate value after resolver restoration | Why |
|---|---|---|---|
| `agent.repro.eth` | `agent-endpoint[web]` | `https://repro-fawn-mu.vercel.app/` | Actual public REPRO web interface |

Read-only discovery endpoint: `https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth`. Current fixture operations: `https://repro-fawn-mu.vercel.app/api/fixture/capabilities`, `/api/fixture/quote`, `/api/fixture/run`, `/api/fixture/verify`. These are deployed HTTP routes; they are not MCP or paid verifier services.

Do **not** publish `agent-endpoint[mcp]` yet: no MCP server is deployed. Do **not** publish a verifier or compute endpoint as a paid service: those deployments and signed metadata are not ready. The operator-gated E2B smoke at `https://repro-fawn-mu.vercel.app/api/sandbox/smoke` is an internal diagnostic, not a public compute service.

After setting the web record, re-run `pnpm check:prerequisites` and verify `GET https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth` returns the new on-chain value. Record the actual ENS transaction ID in `docs/deployments.md`. Until that read succeeds, the record is a requested update, not confirmed evidence.
