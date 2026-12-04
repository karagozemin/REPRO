# ENSv2 record publication plan — updated 7 December 2026

Official ENSIP-26 permits a plain-text `agent-context` and an `agent-endpoint[web]` URL for a human-facing interface. The three REPRO subnames resolved on 6 December, but current 7 December Sepolia reads return the zero resolver and no context for the root or subnames. Restore and verify the namespace before publishing the web endpoint. The public deployment itself has been anonymously checked at `https://repro-fawn-mu.vercel.app/`.

| Name | Record | Candidate value after resolver restoration | Why |
|---|---|---|---|
| `agent.repro.eth` | `agent-endpoint[web]` | `https://repro-fawn-mu.vercel.app/` | Actual public REPRO web interface |

Read-only discovery endpoint: `https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth`. Current fixture operations: `https://repro-fawn-mu.vercel.app/api/fixture/capabilities`, `/api/fixture/quote`, `/api/fixture/run`, `/api/fixture/verify`. These are deployed HTTP routes; they are not MCP or paid verifier services.

Do **not** publish `agent-endpoint[mcp]` yet: no MCP server is deployed. Do **not** publish a verifier or compute endpoint as a paid service: those deployments and signed metadata are not ready. The operator-gated E2B smoke at `https://repro-fawn-mu.vercel.app/api/sandbox/smoke` is an internal diagnostic, not a public compute service.

After setting the web record, re-run `pnpm check:prerequisites` and verify `GET https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth` returns the new on-chain value. Record the actual ENS transaction ID in `docs/deployments.md`. Until that read succeeds, the record is a requested update, not confirmed evidence.
