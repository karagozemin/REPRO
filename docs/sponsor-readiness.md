# Sponsor readiness gates

PASS requires confirmed evidence. Owner for current gates: founder/operator.

| Gate | Status | Evidence / test | Owner | Blocker |
|---|---|---|---|---|
| Hedera external payer and genuine delivered paid job | BLOCKED | None | Founder | Customer, wallet, supported asset, settlement and deployment absent |
| Hedera outbound paid input and reconciled ledger | BLOCKED | None | Founder | Provider, wallet, settlement and actual costs absent |
| Hedera HCS receipt anchor and explorer references | IN_PROGRESS | Unpaid fixture receipt at topic `0.0.11765207`, sequence 1; `docs/deployments.md` | Founder | Paid-job receipt anchor and actual job economics absent |
| ENS registered resolving name and runtime discovery | IN_PROGRESS | Registry ownership and records reverified through official ENSv2 implementation after proxy root changed; production API 200 for root and three subnames in `dpl_DNFui2D4eud82q23iVrmeJkYjToh` | Founder | Canonical proxy still uses another root; endpoint and signed service identity remain absent |
| ENS public clean-session demo and update/revoke test | BLOCKED | Anonymous public ENS API, `/agents`, and docs returned 200 after recovery | Founder | Publish endpoint through owner wallet, then on-chain update/revoke test |
| ParticleCS official governed account with allowed/rejected actions | BLOCKED | None | Founder | Documentation verification, deployment and accounts absent |
| ParticleCS compliant demo, FEEDBACK.md and form submission | NOT_STARTED | None | Founder | Integration must pass first |
| Finalist working public product and truthful submission | BLOCKED | Local fixture only | Founder | Public full economic workflow absent |
