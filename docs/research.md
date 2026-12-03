# Source verification

| Claim | Source | Status |
|---|---|---|
| Blocky402 x402 v2 flow uses `PAYMENT-REQUIRED`, `PAYMENT-SIGNATURE`, `/verify`, `/settle` | https://blocky402.com/docs/quickstart/ | Official documentation read 6 December 2026; SDK not yet used |
| Hosted facilitator currently lists `hedera:testnet` with `exact` v2 | https://api.testnet.blocky402.com/supported | Live endpoint queried 6 December 2026; supported asset not established |
| ENSv2 has hierarchical registries and permissioned resolver model | https://docs.ens.domains/ensv2/overview/ | Official documentation read 6 December 2026; no name registered or SDK used |
| ENSv2 read APIs use Universal Resolver; viem >=2.35.0 is listed as ready | https://docs.ens.domains/ensv2/tutorial-app-developers/ and https://docs.ens.domains/web/ensv2-readiness/ | Official docs read; viem 2.58.10 installed, no live name resolution yet |
| Hedera HBAR native asset id is `0.0.0` | https://blocky402.com/docs/networks/ | Official Blocky402 docs read; no payment smoke test |
| Hedera docs provide native SDK and HCS sections | https://docs.hedera.com/ | Official documentation index read; exact HCS SDK operation not yet selected |
| RFC 8785 defines canonical JSON for cryptographic hashing | https://www.rfc-editor.org/rfc/rfc8785 | Official RFC read; implementation uses `json-canonicalize` package, interoperability not independently audited |
| Bloxchain official developer documentation | https://docs.bloxchain.app/developers | Browser access failed; no SDK or contract use attempted |
