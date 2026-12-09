import './style.css';
import type { ReactNode } from 'react';
import Image from 'next/image';

export const metadata = {
  metadataBase: new URL('https://repro-fawn-mu.vercel.app'),
  title: 'REPRO — Proof is the product',
  description: 'Reproducible software verification evidence, signed receipts and live chain references.',
  icons: { icon: '/brand/repro-mark.png', apple: '/brand/repro-mark.png' },
  openGraph: { title: 'REPRO — Proof is the product', description: 'Don’t trust the claim. Reproduce it.', images: ['/brand/repro-mark.png'] },
};
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><header className="topbar"><a className="brand" href="/" aria-label="REPRO home"><span className="brand-mark" aria-hidden="true"><Image src="/brand/repro-mark.png" alt="" width={102} height={102} priority /></span><span>REPRO<span className="brand-dot">.</span></span></a><nav aria-label="Main navigation"><a href="/verify">Verify</a><a href="/repositories">Repository intake</a><a href="/agents">Agents</a><a href="/receipts">Proofs</a><a href="/network">Network</a><a href="/jobs">Jobs</a><a href="/policies">Policies</a><a href="/treasury">Treasury</a><a href="/receipts/verify">Receipt check</a><a href="/docs">Docs</a></nav><span className="mode">OWNED FIXTURE · NO PAYMENTS</span></header>{children}<footer><span className="footer-brand"><span className="brand-mark" aria-hidden="true"><Image src="/brand/repro-mark.png" alt="" width={102} height={102} /></span><span>REPRO / Proof is the product.</span></span><span>New fixture runs are unanchored; two published operator receipts have HCS commitments.</span></footer></body></html>;
}
