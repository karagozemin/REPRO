#!/usr/bin/env python3
"""Build REPRO's evidence-led, narrated submission film without external imagery."""
from __future__ import annotations

import html
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "video"
ASSETS = OUT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

SCENES = [
    (15, "THE HOOK", "Who proves the code?", [
        ("01 / CLAIM", "AI-generated software", "A fluent answer can still hide a failing test."),
        ("02 / REPRODUCE", "Execute the assertion", "A result needs an observable, repeatable path."),
        ("03 / EVIDENCE", "Sign the outcome", "REPRO / Proof is the product.")],
     "AI agents can write code. But who proves that it actually works? REPRO turns a software claim into an executed assertion and a signed evidence receipt. Proof is the product."),
    (25, "THE TRUST GAP", "Generation scales. Trust does not.", [
        ("SUPPLY", "Code is inexpensive", "Agents can generate patches continuously."),
        ("BOTTLENECK", "Verification remains costly", "Tests, compute, context, and independent review are fragmented."),
        ("MISSING LINK", "Portable evidence", "A claim needs a result another party can inspect.")],
     "Autonomous development creates a trust gap. Generating software is becoming inexpensive. Independently verifying its behavior still requires compute, a clear specification, reliable provenance, and someone willing to pay. A passing claim without reproducible evidence does not close that gap."),
    (25, "THE SOLUTION", "A verification economy", [
        ("REQUEST", "Specification", "Customer or agent asks what must be proven."),
        ("DECIDE", "Economic policy", "Estimate cost and reject work outside budget."),
        ("DELIVER", "Signed evidence", "Run, record, and make the result inspectable.")],
     "REPRO is designed as an autonomous software verification economy. The intended lifecycle runs from request, economic evaluation, payment, verification procurement, isolated execution, signed evidence, to settlement. Today, a free owned fixture executes, produces a signed receipt, and verifies its integrity. Payment, procurement, and settlement remain release gates."),
    (30, "ECONOMIC INTELLIGENCE", "Every job has a price and a risk", [
        ("ESTIMATE", "Compute + verifier + fees", "Integer-unit cost model plus contingency and target margin."),
        ("ACCEPT / EXAMPLE", "Cost 60 / budget 100", "Illustrative policy outcome: sufficient budget; no revenue."),
        ("DECLINE / LIVE FIXTURE", "Budget 1", "API returns UNPROFITABLE before execution.")],
     "An autonomous verifier must decide whether to work at all. REPRO's implemented policy estimates compute, inference, verifier, network, and contingency costs using integer units. It checks margin, budget, and spend rules before execution. A one-unit fixture budget is declined as unprofitable. The figures on screen are examples, not customer payments or revenue. Real treasury and provider procurement are still planned."),
    (30, "TECHNICAL ARCHITECTURE", "From decision to inspectable result", [
        ("CORE", "Policy + state guards", "Canonical hashing, Ed25519 signing, receipt checks."),
        ("EXECUTION", "Owned fixture / E2B smoke", "Local server fixture; separate remote fixed-code sandbox."),
        ("NETWORK", "ENS + Hedera reads", "Live identity records and confirmed HCS infrastructure.")],
     "The repository separates a policy and evidence core from the public Next.js interface and local Fastify API. The owned fixture runs server-side and yields a canonical hash with an Ed25519 signature. A separate operator-only E2B smoke verified isolated remote execution. Live Sepolia ENS reads provide identity context, and Hedera mirror reads expose confirmed infrastructure. Durable paid orchestration and HCS receipt anchoring are not active."),
    (25, "HEDERA TESTNET", "Audit infrastructure, verified", [
        ("ACCOUNT", "0.0.11764517", "Configured testnet account confirmed against mirror data."),
        ("HCS TOPIC", "0.0.11765207", "ConsensusCreateTopic / SUCCESS."),
        ("TRANSACTION", "0.0.11764517@1796574225.178989752", "Fee: 59,733,587 tinybar. No receipt anchored yet.")],
     "Hedera testnet confirms the agent account and HCS topic shown on screen. A successful consensus transaction created the topic, with a charged network fee visible in the mirror node. This is real audit infrastructure. Customer payment, profit, and receipt anchoring are not yet evidenced."),
    (25, "ENS ON SEPOLIA", "A real agent namespace", [
        ("ROOT", "repro.eth", "Registered namespace on Sepolia."),
        ("AGENT", "agent.repro.eth", "Description: Autonomous software verification and economic orchestration agent."),
        ("SERVICES", "verifier.repro.eth / compute.repro.eth", "Live description and agent-context records; no endpoint records.")],
     "On Sepolia, REPRO resolves its registered root and three subnames: agent, verifier, and compute dot repro dot eth. Live resolver reads return description and agent-context records. The agent description says, Autonomous software verification and economic orchestration agent. Web and MCP endpoints are absent, so service endpoint discovery is not claimed."),
    (30, "IMPLEMENTATION EVIDENCE", "Run it. Inspect it. Verify it.", [
        ("E2B", "Remote sandbox: PASS", "Fixed assertion ran; outbound HTTP yielded no app response."),
        ("RECEIPT", "Integrity: VALID / tamper: INVALID", "Owned fixture FAIL is a valid observed result."),
        ("QUALITY GATES", "10 tests / lint / types / build", "All passed for commit 72022cd before this film.")],
     "Here is what actually works. A remote E2B sandbox executed the fixed assertion and was terminated. Outbound HTTP received no application-level response. The public owned fixture can produce a deliberate fail result with a valid signature. Alter a signed field and verification returns invalid. Ten automated tests pass; lint, type checking, and the production build pass. The deployed site exposes the chain and ENS observations directly."),
    (25, "THE NEXT PROOF", "Don't trust the claim. Reproduce it.", [
        ("LIVE", "repro-fawn-mu.vercel.app", "Public product and documentation."),
        ("SOURCE", "github.com/karagozemin/REPRO", "Code, PRD, status, and evidence register."),
        ("VISION", "Agents exchange verifiable evidence", "Real paid verification is the next release gate.")],
     "Our long-term vision is an economy where autonomous agents exchange verifiable evidence, not merely information. Today, REPRO proves a working verification slice and real identity, sandbox, and audit infrastructure. The remaining paid workflow is documented openly. Explore the live product and source. Don't trust the claim. Reproduce it. REPRO. Proof is the product."),
]
VOICE_RATES = [145, 150, 185, 175, 185, 145, 180, 175, 180]

def esc(s): return html.escape(str(s), quote=True)

def txt(x, y, s, size=32, fill="#f3f5f1", weight=400, family="Helvetica Neue"):
    return f'<text x="{x}" y="{y}" fill="{fill}" font-family="{family}" font-size="{size}" font-weight="{weight}">{esc(s)}</text>'

def svg_for(scene_i, stage):
    duration, eyebrow, title, cards, _ = SCENES[scene_i]
    accent = "#C0FA75"
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">',
         '<defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#0b0e0c"/><stop offset="1" stop-color="#141b15"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="12"/></filter></defs>',
         '<rect width="1920" height="1080" fill="url(#bg)"/>',
         '<path d="M0 150 H1920 M0 930 H1920" stroke="#28372c" stroke-width="2"/>',
         '<circle cx="1610" cy="395" r="240" fill="#C0FA75" opacity=".035" filter="url(#glow)"/>']
    s += [txt(100, 94, "REPRO", 42, accent, 750), txt(290, 91, "PROOF IS THE PRODUCT", 19, "#8eaa8d", 600),
          txt(100, 230, f"0{scene_i+1} / {eyebrow}", 26, accent, 650), txt(100, 320, title, 72, "#f3f5f1", 650)]
    if scene_i == 0:
        s.append(txt(100, 390, "AI claims  →  reproducible execution  →  signed evidence", 28, "#9bb099"))
    else:
        s.append(txt(100, 390, "IMPLEMENTED EVIDENCE  /  CLEAR RELEASE GATES", 24, "#8ba48a", 600))
    for j, (label, heading, body) in enumerate(cards):
        x = 100 + j*575
        active = j <= stage
        stroke = accent if j == stage else "#334536"
        fill = "#1b281d" if active else "#111a13"
        s.append(f'<rect x="{x}" y="470" width="530" height="300" rx="20" fill="{fill}" stroke="{stroke}" stroke-width="{3 if j == stage else 1}"/>')
        s.append(txt(x+30, 530, label, 24, accent if active else "#6f8870", 650))
        size = 37 if len(heading)<24 else 31
        heading_lines = [heading]
        if len(heading)>31:
            if "@" in heading:
                prefix, suffix=heading.split("@",1)
                heading_lines=[prefix+"@", suffix]
            elif " / " in heading:
                prefix, suffix=heading.split(" / ",1)
                heading_lines=[prefix+" /",suffix]
            else:
                words=heading.split()
                heading_lines=[" ".join(words[:len(words)//2])," ".join(words[len(words)//2:])]
            size=28
        for h, heading_line in enumerate(heading_lines):
            s.append(txt(x+30, 600+h*36, heading_line, size, "#f3f5f1" if active else "#a3b2a1", 600))
        # Wrap long bodies to fit the card.
        words, lines, line = body.split(), [], ""
        for word in words:
            trial = (line+" "+word).strip()
            if len(trial)>43 and line:
                lines.append(line); line=word
            else: line=trial
        if line: lines.append(line)
        for k, line in enumerate(lines[:4]): s.append(txt(x+30, (688 if len(heading_lines)>1 else 670)+k*31, line, 22, "#aebcad"))
        if j<2:
            s.append(f'<path d="M{x+532} 620 H{x+568}" stroke="{accent if j<stage else "#536954"}" stroke-width="4"/>')
            s.append(f'<path d="M{x+558} 611 l12 9 -12 9" fill="none" stroke="{accent if j<stage else "#536954"}" stroke-width="4"/>')
    if scene_i == 5:
        s.append(txt(100, 845, "MIRROR: testnet.mirrornode.hedera.com/api/v1/transactions/0.0.11764517-1796574225-178989752", 22, "#9fb59e", 400, "Menlo"))
        s.append(txt(100, 879, "HASHSCAN: hashscan.io/testnet/topic/0.0.11765207", 22, "#9fb59e", 400, "Menlo"))
    elif scene_i == 6:
        s.append(txt(100, 845, "agent-context: REPRO evaluates verification jobs, manages budgets, purchases verification services,", 21, "#9fb59e", 400, "Menlo"))
        s.append(txt(100, 878, "and delivers signed software evidence.  /  Observed record, not a live paid workflow.", 21, "#9fb59e", 400, "Menlo"))
    elif scene_i == 7:
        s.append(txt(100, 850, "$ pnpm test      10 passed  |  $ pnpm lint      passed  |  $ pnpm typecheck      passed", 23, "#9fb59e", 400, "Menlo"))
    else:
        s.append(txt(100, 850, "PUBLIC TESTNET EVIDENCE  •  NO CUSTOMER REVENUE CLAIMED", 21, "#9fb59e", 550))
    s.append(txt(100, 985, "REPRO  /  ETHGLOBAL AGENTIC MARKETS", 20, "#91a791", 600))
    s.append(txt(1625, 985, f"{sum(a[0] for a in SCENES[:scene_i]):03d}–{sum(a[0] for a in SCENES[:scene_i+1]):03d}s", 20, "#91a791", 500))
    s.append(f'<rect x="100" y="1025" width="1720" height="3" fill="#263a2a"/><rect x="100" y="1025" width="{1720*(scene_i+((stage+1)/3))/9:.1f}" height="3" fill="{accent}"/>')
    s.append('</svg>')
    return ''.join(s)

def run(args): subprocess.run(args, check=True)

def main():
    manifest=[]
    for i, (duration, _, _, _, narration) in enumerate(SCENES):
        narration_path=ASSETS/f"scene-{i+1:02d}.txt"
        narration_path.write_text(narration+"\n")
        audio=ASSETS/f"scene-{i+1:02d}.aiff"
        run(["say", "-v", "Samantha", "-r", str(VOICE_RATES[i]), "-f", str(narration_path), "-o", str(audio)])
        info=json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(audio)]))
        actual=float(info["format"]["duration"])
        if actual > duration-0.1: raise RuntimeError(f"Scene {i+1}: narration {actual:.1f}s exceeds {duration}s")
        manifest.append({"scene":i+1,"duration":duration,"narration_seconds":round(actual,2),"script":narration})
        for stage in range(3):
            stem=f"scene-{i+1:02d}-{stage+1}"
            svg=ASSETS/f"{stem}.svg"
            png=ASSETS/f"{stem}.png"
            svg.write_text(svg_for(i,stage))
            run(["sips", "-s", "format", "png", str(svg), "--out", str(png)])
    (OUT/"narration-and-storyboard.json").write_text(json.dumps(manifest,indent=2)+"\n")
    # A video-only concat list supplies exactly 230 seconds of progressive diagrams.
    listpath=ASSETS/"slides.ffconcat"
    lines=["ffconcat version 1.0"]
    for i,(duration,*_) in enumerate(SCENES):
        for stage in range(3):
            lines += [f"file 'scene-{i+1:02d}-{stage+1}.png'", f"duration {duration/3:.9f}"]
    lines.append("file 'scene-09-3.png'")
    listpath.write_text("\n".join(lines)+"\n")
    # Pad each voice scene with silence to preserve the nine-scene timeline.
    for i,(duration,*_) in enumerate(SCENES):
        run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(ASSETS/f"scene-{i+1:02d}.aiff"),"-af","apad", "-t",str(duration),"-ar","48000","-ac","2",str(ASSETS/f"scene-{i+1:02d}.m4a")])
    alist=ASSETS/"audio.ffconcat"
    alist.write_text("ffconcat version 1.0\n"+"\n".join(f"file 'scene-{i+1:02d}.m4a'" for i in range(9))+"\n")
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
         "-f", "concat", "-safe", "0", "-i", str(listpath),
         "-f", "concat", "-safe", "0", "-i", str(alist),
         "-filter_complex", "[0:v]fps=30,format=yuv420p[v];[1:a]aresample=async=1:first_pts=0[a]",
         "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast",
         "-crf", "20", "-c:a", "aac", "-b:a", "192k", "-t", "230",
         "-movflags", "+faststart", str(ROOT/"REPRO-DEMO.mp4")])
    return manifest

if __name__ == "__main__":
    m=main()
    print("Prepared",len(m),"scenes /",sum(x["duration"] for x in m),"seconds")
