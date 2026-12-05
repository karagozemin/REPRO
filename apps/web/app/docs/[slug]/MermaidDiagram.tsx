'use client';

import { useEffect, useState } from 'react';

let renderer: Promise<typeof import('mermaid').default> | undefined;

function loadRenderer() {
  renderer ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      themeVariables: {
        background: '#10120f',
        primaryColor: '#191d18',
        primaryTextColor: '#f1f4ea',
        primaryBorderColor: '#c0fa75',
        lineColor: '#c0fa75',
        secondaryColor: '#242a1f',
        secondaryTextColor: '#f1f4ea',
        tertiaryColor: '#191d18',
        tertiaryTextColor: '#f1f4ea',
      },
    });
    return mermaid;
  });
  return renderer;
}

export default function MermaidDiagram({ source }: { source: string }) {
  const [svg, setSvg] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void loadRenderer().then(async mermaid => {
      const result = await mermaid.render(`repro-diagram-${crypto.randomUUID()}`, source);
      if (active) setSvg(result.svg);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [source]);

  if (failed) return <pre><code className="language-mermaid">{source}</code></pre>;
  return <div className="diagram" role="img" aria-label="Architecture diagram">{svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <span className="diagram-loading">Rendering architecture diagram…</span>}</div>;
}
