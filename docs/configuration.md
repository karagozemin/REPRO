# Local configuration

The local configuration file is `/Users/eminkaragoz/Desktop/projects/REPRO/.env`. It was created with mode `0600`. The tracked `.env.example` contains only public values and blank placeholders. The root `.env` is loaded by the API and Next.js app; only `NEXT_PUBLIC_API_URL` is intended for browser exposure. Never place a private key in any `NEXT_PUBLIC_` variable. `pnpm check:prerequisites` prints only presence flags and public ENS/facilitator checks.

## Fill now for the next live steps

| Variable | Required for | Expected value |
|---|---|---|
| `HEDERA_AGENT_ACCOUNT_ID` | Hedera account verification, HCS topic creation, payments | Actual numeric testnet ID, e.g. `0.0.x` (not supplied in chat) |
| `HEDERA_AGENT_PRIVATE_KEY` | Hedera signing | Your existing HEX key; do not paste in chat |
| `HEDERA_AGENT_KEY_TYPE` | Correct key parsing | `ECDSA` or `ED25519`, matching the account key |
| `E2B_API_KEY` | Remote sandbox smoke and execution | Your E2B secret key |
| `DATABASE_URL` | Durable paid-job state and reconciled ledger | Valid hosted `postgresql://user:password@host/database` connection string with least-privilege app credentials; configured locally and connected on 7 December |

The private-key type is essential: HEX encoding alone does not identify ECDSA versus Ed25519. The HCS topic creation script refuses to send a transaction if its derived public key does not match the on-chain account key. Topic `0.0.11765207` was confirmed on testnet; do not create another topic for this deployment.

## Fill when enabling the corresponding feature

| Variable | Requirement |
|---|---|
| `ENS_SIGNER_PRIVATE_KEY` | Optional only for delegated automated ENS writes. The prepared [MetaMask approval UI](https://repro-fawn-mu.vercel.app/ens-admin) uses the owner wallet directly and never needs this key. Existing `agent-context` records alone do not provide an endpoint. |
| `RECEIPT_SIGNING_PRIVATE_KEY` | Ed25519 PKCS8 DER encoded as base64url. A generated key is stored in ignored local `.env` and Vercel Production Secret. Keep the same key for historical receipts; rotation needs a published key history. |
| `HEDERA_VERIFIER_ACCOUNT_ID`, `HEDERA_VERIFIER_PRIVATE_KEY`, `HEDERA_VERIFIER_KEY_TYPE`, `VERIFIER_SIGNING_PRIVATE_KEY` | The affiliated verifier account `0.0.11799043` and keys are configured locally. Only `VERIFIER_SIGNING_PRIVATE_KEY` and the public account ID were installed in the separate verifier Vercel project; its Hedera payment private key remains local. This service is same-operator and unpaid. |
| `VERIFIER_OPERATOR_AUTH_SECRET` | Dedicated local secret installed as `OPERATOR_AUTH_SECRET` only in the verifier Vercel project. The public capabilities route needs no token; E2B observation does. |
| `OPERATOR_AUTH_SECRET` | Required before operator policy and treasury routes are exposed. |
| `E2B_TEMPLATE_ID`, `E2B_TEMPLATE_BUILD_ID` | Required together for the operator pinned-repository runner. The private REPRO template ID/build ID are documented in `docs/deployments.md` and configured in ignored local `.env`; the runner fails closed on a changed build. The Vercel owned-fixture smoke may use the provider default. A provider build ID is not an OCI image digest or a public-code security approval. |
| `LLM_API_KEY` | Required when a structured AI planner is enabled. |
| `ARTIFACT_BUCKET` | Required for private durable artifacts. |
| `BLOXCHAIN_CHAIN_ID`, `BLOXCHAIN_RPC_URL`, `BLOXCHAIN_ACCOUNT_ADDRESS`, `BLOXCHAIN_OPERATOR_PRIVATE_KEY`, `BLOXCHAIN_AGENT_PRIVATE_KEY` | Required only after the governed reserve is implemented and `BLOXCHAIN_ENABLED=true`. This reserve is separate from Hedera. |

`HEDERA_HCS_TOPIC_ID=0.0.11765207` is a real confirmed topic. The creation script refuses duplicate creation while this ID is configured.

The verifier Vercel project has `SERVICE_ROLE=verifier`, public `HEDERA_VERIFIER_ACCOUNT_ID`, `E2B_TEMPLATE_ID`, `E2B_TEMPLATE_BUILD_ID`, and server-side secrets `VERIFIER_SIGNING_PRIVATE_KEY`, `E2B_API_KEY`, `OPERATOR_AUTH_SECRET`. The original web project does not receive the verifier private key or Hedera verifier payment key. The separate project is connected to the official GitHub repository. `pnpm probe:verifier:production` checks its public metadata, private execution gate and signed real E2B diagnostic without printing credentials.

`pnpm check:prerequisites` reports `paidJobInfrastructure.database` as `MISSING`, `INVALID`, `LOCAL_ONLY` or `HOSTED_CONFIGURED` without printing the URL. `HOSTED_CONFIGURED` checks syntax and nonlocal host only; it does not prove connectivity or migration success. `pnpm db:migrate` refuses any other state. On 7 December, the operator supplied a hosted URL and three migrations applied. `pnpm test:db` checks the balanced journal and lease/recovery path with rolled-back transactions; no test rows persist.

## Already populated public values

`APP_MODE=fixture` keeps paid and public-code paths disabled. Local URLs/ports are `3000` and `4100`. The configured Hedera network is `testnet`, its mirror-node base URL is `https://testnet.mirrornode.hedera.com`, and the x402 v2 testnet facilitator is `https://api.testnet.blocky402.com`, with `hedera:testnet`, `exact`, and native HBAR asset ID `0.0.0`. The facilitator fee payer must be fetched from `/supported` at runtime. ENS is configured for Sepolia chain `11155111`, RPC `https://ethereum-sepolia-rpc.publicnode.com`, root `repro.eth`, and the `agent`, `verifier`, and `compute` subnames. The `~0.01 ETH` balance reported by the operator is not stored as a configuration or accounting fact.

## Release flags and commands

The application server currently refuses `APP_MODE=testnet`; filling `.env` does not expose payments prematurely. `pnpm check:prerequisites` is read-only. `pnpm smoke:e2b` creates a time-limited E2B sandbox and tests a fixed assertion and blocked outbound internet. `pnpm provision:hcs -- --create` is the one transaction-capable preparation script; run it only after the Hedera key/account check and record its actual output. A failed or ambiguous topic-creation attempt must be reconciled on-chain before retrying.
