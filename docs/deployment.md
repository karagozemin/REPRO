# Vercel deployment

The Vercel project uses the repository root and `vercel.json`: install with pnpm, build `@repro/web`, deploy `apps/web/.next`. The root `.env` and `.local` directory are excluded by both Git and `.vercelignore`. Never upload the Hedera private key, ENS signer key, or local PostgreSQL socket URL to the frontend deployment.

## Required public production environment variables

Set these on the Vercel project for Production (and Preview if desired):

```text
ENS_CHAIN_ID=11155111
ENS_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
ENS_ROOT_NAME=repro.eth
ENS_AGENT_NAME=agent.repro.eth
ENS_VERIFIER_NAME=verifier.repro.eth
ENS_COMPUTE_NAME=compute.repro.eth
HEDERA_AGENT_ACCOUNT_ID=0.0.11764517
HEDERA_HCS_TOPIC_ID=0.0.11765207
HEDERA_HCS_CREATE_TX_ID=0.0.11764517-1796574225-178989752
HEDERA_MIRROR_NODE_URL=https://testnet.mirrornode.hedera.com
X402_FACILITATOR_URL=https://api.testnet.blocky402.com
```

Operator-only E2B rerun requires `E2B_API_KEY` and a long random `OPERATOR_AUTH_SECRET` set as sensitive Production variables. The operator-only treasury view additionally needs a hosted PostgreSQL `DATABASE_URL`, now configured as a Production Secret. These are server-only; do not expose them with `NEXT_PUBLIC_`. The public fixture and receipt explorer do not require the database. Paid jobs still require authorization, payment and reconciliation work; never use the stopped local PostgreSQL socket URL in Vercel.

`CUSTOMER_QUOTE_SIGNING_PRIVATE_KEY` is an empty local placeholder for a future distinct Ed25519 quote signer. The tested customer-quote module is not invoked by production routes. Generate and install a dedicated signer only when a live provider offer, durable quote storage and payment gate are ready; keep it server-side and never publish its private material.

## CLI commands

From the repository root, with Vercel CLI authenticated:

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm dlx vercel link --yes --project repro
pnpm dlx vercel env add ENS_RPC_URL production
# Repeat `vercel env add NAME production` for every public variable above.
pnpm dlx vercel deploy --prod --yes
```

The CLI prompts for values, avoiding shell history for secrets. Use `vercel env add E2B_API_KEY production --sensitive`, `vercel env add OPERATOR_AUTH_SECRET production --sensitive`, and `vercel env add DATABASE_URL production --sensitive` when enabling the corresponding operator features. After changing any production environment variable, redeploy.

Deployed at `https://repro-fawn-mu.vercel.app`, the public routes are `/`, `/verify`, `/receipts`, `/receipts/verify`, `/agents`, `/network`, `/jobs`, `/treasury`, `/repositories`, and `/docs`. Machine-readable public reads are `GET /api/agents/repro.eth`, `GET /api/agents/agent.repro.eth`, `GET /api/agents/verifier.repro.eth`, `GET /api/agents/compute.repro.eth`, `GET /api/public-receipts`, `GET /api/public-receipts/:id`, and `GET /api/chain`. The 7 December canonical proxy upgrade changed the registry root and caused the old deployment's ENS routes to return 503. The updated implementation verifies and reads the original ENSv2 deployment directly when the proxy root differs. Owner-approved agent MCP and verifier web records now resolve live through that hierarchy; see [actual transaction evidence](../evidence/ens-endpoint-publication-2026-12-09.json). `POST /api/sandbox/smoke`, `POST /api/repositories/stage`, `GET /api/treasury/summary`, `GET /api/jobs` and `GET /api/jobs/:id` are operator-only. The published MCP and verifier web URLs are non-payable; no verifier procurement endpoint is authorized.

Verify from a clean browser and `curl` before reporting a live URL. `GET /api/treasury/summary` requires `Authorization: Bearer <operator token>` and returns only hosted records; it is not a public balance endpoint. New free fixture receipts remain browser-session local; the two previously published HCS-anchored receipts have stable public pages under `/receipts/:id`. Downloaded JSON can also be verified independently at `/receipts/verify`.

`GET /api/x402/capabilities` reads the configured testnet facilitator's current `/supported` response. It is a public, read-only protocol check, not a purchase route; absence or failure returns 503. The production `X402_FACILITATOR_URL` variable is configured as a server-side Vercel value.

## Verified production deployment

Vercel deployment `dpl_6Wr7g7f6L5atH4zse7AH75Se7keg` reached READY on 6 December 2026 and was aliased to `https://repro-fawn-mu.vercel.app`. Anonymous HTTP checks returned 200 for `/`, `/docs`, `/api/chain`, all three `/api/agents/:name` routes, and fixture capabilities. A live free fixture returned a FAIL receipt with VALID signature integrity; a tampered receipt returned INVALID; an insufficient fixture budget returned `UNPROFITABLE`; unauthenticated E2B POST returned 403; authenticated fixed E2B smoke returned PASS with denied outbound HTTP. This does not satisfy paid-job acceptance criteria.
