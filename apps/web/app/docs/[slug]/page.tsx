import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { documents } from '../../../generated/docs';
export function generateStaticParams() { return documents.map(doc => ({ slug: doc.slug })); }
export default async function DocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const document = documents.find(doc => doc.slug === slug);
  if (!document) notFound();
  return <main className="shell doc-layout"><aside className="doc-nav"><a href="/docs">← All documents</a>{documents.map(doc => <a aria-current={doc.slug === slug ? 'page' : undefined} href={`/docs/${doc.slug}`} key={doc.slug}>{doc.title}</a>)}</aside><article className="doc-content"><div className="eyebrow">SOURCE / {document.path}</div><ReactMarkdown remarkPlugins={[remarkGfm]}>{document.content}</ReactMarkdown></article></main>;
}
