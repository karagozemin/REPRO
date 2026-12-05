import './style.css';
import type { ReactNode } from 'react';

export const metadata = { title: 'REPRO — Proof is the product', description: 'Reproducible software verification evidence.' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><header className="topbar"><a className="brand" href="/">REPRO<span className="brand-dot">.</span></a><nav aria-label="Main navigation"><a href="/verify">Verify</a><a href="/repositories">Repository intake</a><a href="/agents">Agents</a><a href="/receipts">Proofs</a><a href="/network">Network</a><a href="/treasury">Treasury</a><a href="/receipts/verify">Receipt check</a><a href="/docs">Docs</a></nav><span className="mode">OWNED FIXTURE · NO PAYMENTS</span></header>{children}<footer><span>REPRO / Proof is the product.</span><span>New fixture runs are unanchored; two published operator receipts have HCS commitments.</span></footer></body></html>;
}
