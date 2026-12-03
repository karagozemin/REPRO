# Security model

Current execution is limited to a fixed, owned in-process fixture. The strict API schema rejects repository URLs, arbitrary commands, extra fields and mismatched fixture digests. It is not safe to extend this runner to untrusted code. Public repository execution requires an isolated ephemeral runner, constrained fetch, disabled execution network, resource limits, and no host secrets or mounts.

Receipt signing uses a distinct generated Ed25519 key per API process. Receipts and keys are not durable; restart invalidates API lookup, although downloaded receipts can still be checked against their embedded public key. Embedded keys do not establish trusted signer identity. Production needs key custody, published key history, rotation, durable storage and HCS anchoring.

No payment credentials are loaded. The purchase endpoint returns `PAYMENT_UNAVAILABLE` without settling or queuing work. No financial or blockchain claims are made from fixture activity. Report vulnerabilities privately to the repository owner; no public contact has been configured yet.
