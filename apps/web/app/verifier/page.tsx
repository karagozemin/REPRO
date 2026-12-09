import Link from 'next/link';
import { signerFromPkcs8 } from '../../../../packages/core/src/index';

export const dynamic = 'force-dynamic';

export default function VerifierServicePage() {
  const active = process.env.SERVICE_ROLE === 'verifier' && !!process.env.VERIFIER_SIGNING_PRIVATE_KEY &&
    !!process.env.HEDERA_VERIFIER_ACCOUNT_ID && !!process.env.E2B_TEMPLATE_BUILD_ID;
  const keyId = active ? signerFromPkcs8(process.env.VERIFIER_SIGNING_PRIVATE_KEY!).keyId : null;
  const accountId = active ? process.env.HEDERA_VERIFIER_ACCOUNT_ID : null;
  return <main className="shell inner verifier-service"><div className="eyebrow">REPRO / VERIFIER SERVICE</div>
    <h1>Evidence from a<br/><em>separate key.</em></h1>
    <p className="intro">A REPRO-operated verifier identity with its own Hedera testnet account and Ed25519 evidence signer. The currently enabled route observes only a fixed REPRO-owned fixture inside E2B and requires operator authorization.</p>
    <div className="panel"><div className="panel-title"><span>SERVICE STATE</span><span>{active ? 'OWNED FIXTURE ONLY' : 'UNAVAILABLE HERE'}</span></div>
      <div className="metric"><span>Affiliation</span><strong>SAME_OPERATOR</strong></div>
      <div className="metric"><span>Payment</span><strong>NOT ENABLED</strong></div>
      <div className="metric"><span>Public repository execution</span><strong>DISABLED</strong></div>
      {accountId && <div className="metric"><span>Hedera testnet account</span><strong><a href={`https://hashscan.io/testnet/account/${accountId}`}>{accountId} ↗</a></strong></div>}
      {keyId && <div className="metric"><span>Evidence signer key ID</span><strong className="mono">{keyId}</strong></div>}
      <p>The diagnostic proves the operator signed a recorded E2B observation. It does not claim independent corroboration, a customer purchase, or a paid verifier result.</p>
      <Link href="/api/verifier/capabilities">Read service capabilities ↗</Link>
    </div>
    <div className="notice">Proof is the product. For the current paid-job acceptance boundary and linked evidence, see the <Link href="/docs/status">implementation matrix</Link>.</div>
  </main>;
}
