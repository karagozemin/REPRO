# REPRO agent tools over MCP

REPRO serves a stateless Streamable HTTP Model Context Protocol endpoint at **`https://repro-fawn-mu.vercel.app/mcp`**. It uses the official TypeScript MCP SDK v2.5.0 and exposes six public, read-only tools. The endpoint is intended for coding agents that need actual ENS records and independently checkable evidence. It does **not** accept customer payment, run arbitrary repositories, procure a paid verifier or create a durable job. These operations remain disabled until the [PRD acceptance gates](../IMPLEMENTATION_STATUS.md) pass.

```json
{
  "mcpServers": {
    "repro": { "url": "https://repro-fawn-mu.vercel.app/mcp" }
  }
}
```

Your MCP client must support Streamable HTTP. The server answers JSON for normal tool calls; no token is needed for the public tools. It validates the production Host and request Origin before passing traffic to the SDK, bounds request bodies to 128 KiB and creates a fresh server instance per request. An operator token is not accepted through this public endpoint.

| Tool | Input | Actual behavior |
|---|---|---|
| `repro_status` | None | States free fixture mode, current disabled payment/public-code boundaries and evidence URLs. |
| `resolve_repro_agent` | One of `repro.eth`, `agent.repro.eth`, `verifier.repro.eth`, `compute.repro.eth` | Reads the current ENSv2 resolver and text records on Sepolia. If the hierarchy or required record cannot be verified, returns a tool error. `procurementEligible` remains false. |
| `list_public_receipts` | None | Rechecks signature, published key and HCS message/transaction for the two unpaid public receipts. |
| `get_public_receipt` | Published receipt UUID | Returns raw receipt JSON and a fresh verification result; unknown IDs fail. |
| `verify_receipt_json` | Receipt object | Checks the canonical digest and signature; checks HCS live when the receipt has an anchor. Integrity, signer identity, reproducibility and independence remain separate statuses. |
| `quote_owned_fixture` | `selector: passes | fails`, `maxBudgetUnits` decimal string | Returns an illustrative, **non-payable** estimate or `UNPROFITABLE`; creates no reservation, customer quote or transaction. |

## Test the endpoint

From the repository root:

```bash
pnpm probe:mcp https://repro-fawn-mu.vercel.app/mcp
```

The probe uses the official MCP client SDK to initialize, list the six tools, resolve `verifier.repro.eth`, check both published HCS receipts, reverify one JSON receipt and confirm that a budget of `1` is declined as `UNPROFITABLE` with `payable: false`. It prints only public names, receipt IDs and statuses. An ENS or mirror outage fails the probe; the server does not substitute hardcoded chain records.

## Boundary to the full paid workflow

The PRD requires MCP read, quote, purchase, job and receipt operations to complete a genuine paid job. This endpoint implements the read and non-payable fixture quote portion only. A purchase tool will be added after durable x402 payment ingestion, unrelated payer evidence, job orchestration and signed paid receipt publication are operational. The owner published the ENS `agent-endpoint[mcp]` record after the production client probe passed. An endpoint record alone does not authorize a payment recipient or prove service independence.

The production client probe passed for all six tools on 9 December 2026. The owner then approved [Sepolia transaction `0x6f6cba5f…e987beb1`](https://sepolia.etherscan.io/tx/0x6f6cba5f8c615cbde894ee0b71ae124b081bdf1589803fcb5f51dcd7e987beb1); a successful receipt emitted a text update from the original resolver and the [live discovery API](https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth) now returns `agent-endpoint[mcp] = https://repro-fawn-mu.vercel.app/mcp`. This establishes a discoverable public read-only agent service, not a payment flow or signed provider identity.

Implementation: [`apps/web/app/mcp/route.ts`](../apps/web/app/mcp/route.ts). Probe: [`scripts/probe-mcp.ts`](../scripts/probe-mcp.ts). Trust boundaries: [Architecture](architecture.md), [Security](../SECURITY.md).
