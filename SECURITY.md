# Security model

Current execution is limited to a fixed, owned in-process fixture. The strict API schema rejects repository URLs, arbitrary commands, extra fields and mismatched fixture digests. It is not safe to extend this runner to untrusted code. Public repository execution requires an isolated ephemeral runner, constrained fetch, disabled execution network, resource limits, and no host secrets or mounts.

The public web deployment uses a persistent Ed25519 signing key held in a Vercel Production Secret; the operator-published public key is in `docs/receipt-trust-roots.json`. Local Fastify uses that key only when configured, otherwise an ephemeral process key. A matching key proves correspondence to this operator-published key, not independent execution. Browser-session receipt lookup is not durable. One unpaid owned-fixture receipt was anchored to HCS; automatic anchoring, key rotation/history, durable storage and paid-job evidence remain release gates. The Hedera payment key stays local and is not in Vercel.

No payment credentials are loaded. The purchase endpoint returns `PAYMENT_UNAVAILABLE` without settling or queuing work. No financial or blockchain claims are made from fixture activity. Report vulnerabilities privately to the repository owner; no public contact has been configured yet.
