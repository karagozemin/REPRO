import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { isValidElement, type ReactNode } from 'react';
import { posix } from 'node:path';
import { documents } from '../../../generated/docs';
import MermaidDiagram from './MermaidDiagram';
export function generateStaticParams() { return documents.map(doc => ({ slug: doc.slug })); }
function documentHref(href: string | undefined, sourcePath: string) {
  if (!href || href.startsWith('#') || href.startsWith('/') || /^[a-z][a-z\d+.-]*:/i.test(href)) return href;
  const [relative, fragment] = href.split('#', 2);
  let path: string;
  try { path = posix.normalize(posix.join(posix.dirname(sourcePath), decodeURIComponent(relative ?? ''))); }
  catch { return '#'; }
  const suffix = fragment ? `#${fragment}` : '';
  const document = documents.find(item => item.path === path);
  return document ? `/docs/${document.slug}${suffix}` : `https://github.com/karagozemin/REPRO/blob/main/${path.split('/').map(encodeURIComponent).join('/')}${suffix}`;
}
export default async function DocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const document = documents.find(doc => doc.slug === slug);
  if (!document) notFound();
  return <main className="shell doc-layout"><aside className="doc-nav"><a href="/docs">← All documents</a>{documents.map(doc => <a aria-current={doc.slug === slug ? 'page' : undefined} href={`/docs/${doc.slug}`} key={doc.slug}>{doc.title}</a>)}</aside><article className="doc-content"><div className="eyebrow">SOURCE / {document.path}</div><ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a({ href, children }) { return <a href={documentHref(href, document.path)}>{children}</a>; }, pre({ children }) { if (isValidElement<{ className?: string; children?: ReactNode }>(children) && children.props.className === 'language-mermaid') return <MermaidDiagram source={String(children.props.children)} />; return <pre>{children}</pre>; } }}>{document.content}</ReactMarkdown></article></main>;
}
