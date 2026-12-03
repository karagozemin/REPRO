# Evidence register

- Local fixture tests: `pnpm test` (10 passing tests as of 6 December 2026). These do not demonstrate external payment, public repository isolation or chain confirmation.
- Blocky402 facilitator: live `GET https://api.testnet.blocky402.com/supported` on 6 December 2026 reported x402 v2 `exact` on `hedera:testnet`. No payment has been signed or settled.
- ENS: live viem reads on Sepolia confirmed `description` and `agent-context` for `agent.repro.eth`, `verifier.repro.eth`, and `compute.repro.eth`; endpoint records were absent. Re-run with `pnpm check:prerequisites`. This does not verify service signer identity or provider readiness.
- External customer, outbound paid input and Bloxchain action: no evidence yet. The public URL is verified below. One unpaid owned-fixture HCS receipt anchor is documented in `docs/deployments.md`; it is not a paid-job anchor.
- E2B: real sandbox `ijba7o3s812zjn426tfpz` was created and killed on 6 December 2026; fixed `2 + 2 == 4` assertion passed, and a blocked outbound HTTP check did not receive an application-level response. This is a sandbox smoke, not execution of a public repository.
- Hedera: actual HCS topic creation was confirmed by the mirror node; see `docs/deployments.md`. This incurred a confirmed `59733587` tinybar testnet fee. It is startup infrastructure funding expenditure, not a customer sale or job cost.

- Public deployment: anonymous HTTPS checks on 6 December 2026 returned 200 for homepage/docs, live Hedera mirror route, three ENS names, and fixture capabilities. Fixture API returned FAIL receipt with VALID integrity, tamper INVALID, and low budget `UNPROFITABLE`. Operator-gated E2B smoke returned PASS and network denied in sandbox `ixh4sd54vcltp10diwjqp`; unauthenticated request returned 403. See `docs/deployment.md` for the exact URL.
