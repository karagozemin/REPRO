# REPRO demo video

Final render: [`REPRO-DEMO.mp4`](../REPRO-DEMO.mp4) — 3:50, 1920×1080, 30 fps, H.264/AAC, English narration, no music.

This film is a programmatic presentation. It does not record the frontend. It distinguishes implemented evidence from planned economic features.

## Storyboard and narration

### Scene 1 · 0:00–0:15

**Narration:** AI agents can write code. But who proves that it actually works? REPRO turns a software claim into an executed assertion and a signed evidence receipt. Proof is the product.

### Scene 2 · 0:15–0:40

**Narration:** Autonomous development creates a trust gap. Generating software is becoming inexpensive. Independently verifying its behavior still requires compute, a clear specification, reliable provenance, and someone willing to pay. A passing claim without reproducible evidence does not close that gap.

### Scene 3 · 0:40–1:05

**Narration:** REPRO is designed as an autonomous software verification economy. The intended lifecycle runs from request, economic evaluation, payment, verification procurement, isolated execution, signed evidence, to settlement. Today, a free owned fixture executes, produces a signed receipt, and verifies its integrity. Payment, procurement, and settlement remain release gates.

### Scene 4 · 1:05–1:35

**Narration:** An autonomous verifier must decide whether to work at all. REPRO's implemented policy estimates compute, inference, verifier, network, and contingency costs using integer units. It checks margin, budget, and spend rules before execution. A one-unit fixture budget is declined as unprofitable. The figures on screen are examples, not customer payments or revenue. Real treasury and provider procurement are still planned.

### Scene 5 · 1:35–2:05

**Narration:** The repository separates a policy and evidence core from the public Next.js interface and local Fastify API. The owned fixture runs server-side and yields a canonical hash with an Ed25519 signature. A separate operator-only E2B smoke verified isolated remote execution. Live Sepolia ENS reads provide identity context, and Hedera mirror reads expose confirmed infrastructure. Durable paid orchestration and HCS receipt anchoring are not active.

### Scene 6 · 2:05–2:30

**Narration:** Hedera testnet confirms the agent account and HCS topic shown on screen. A successful consensus transaction created the topic, with a charged network fee visible in the mirror node. This is real audit infrastructure. Customer payment, profit, and receipt anchoring are not yet evidenced.

### Scene 7 · 2:30–2:55

**Narration:** On Sepolia, REPRO resolves its registered root and three subnames: agent, verifier, and compute dot repro dot eth. Live resolver reads return description and agent-context records. The agent description says, Autonomous software verification and economic orchestration agent. Web and MCP endpoints are absent, so service endpoint discovery is not claimed.

### Scene 8 · 2:55–3:25

**Narration:** Here is what actually works. A remote E2B sandbox executed the fixed assertion and was terminated. Outbound HTTP received no application-level response. The public owned fixture can produce a deliberate fail result with a valid signature. Alter a signed field and verification returns invalid. Ten automated tests pass; lint, type checking, and the production build pass. The deployed site exposes the chain and ENS observations directly.

### Scene 9 · 3:25–3:50

**Narration:** Our long-term vision is an economy where autonomous agents exchange verifiable evidence, not merely information. Today, REPRO proves a working verification slice and real identity, sandbox, and audit infrastructure. The remaining paid workflow is documented openly. Explore the live product and source. Don't trust the claim. Reproduce it. REPRO. Proof is the product.

## Evidence in the film

- Hedera topic creation: [mirror transaction](https://testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752); [HashScan topic](https://hashscan.io/testnet/topic/0.0.11765207). The mirror node is the independently queried source for the recorded success and fee.
- [Live Hedera API](https://repro-fawn-mu.vercel.app/api/chain) and [live ENS API](https://repro-fawn-mu.vercel.app/api/agents/agent.repro.eth).
- [Implementation evidence](../docs/evidence.md), [status matrix](../IMPLEMENTATION_STATUS.md), [source](https://github.com/karagozemin/REPRO).

## Rebuild

`python3 video/build_video.py` creates the voice tracks and slide images with macOS `say` and `sips`. FFmpeg combines them into the MP4. No credentials are needed.
