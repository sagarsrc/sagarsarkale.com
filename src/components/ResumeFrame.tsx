'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Renders the résumé HTML in a srcdoc iframe. srcdoc frames share the page's origin,
 * so the frame can grow to its content height and the page scrolls as one.
 */
export function ResumeFrame({ html }: { html: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(1600);

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    let ro: ResizeObserver | undefined;
    const fit = () => {
      const doc = frame.contentDocument;
      if (!doc?.documentElement) return;
      setHeight(doc.documentElement.scrollHeight);
      ro?.disconnect();
      ro = new ResizeObserver(() => setHeight(doc.documentElement.scrollHeight));
      ro.observe(doc.body);
    };
    frame.addEventListener('load', fit);
    fit();
    return () => { frame.removeEventListener('load', fit); ro?.disconnect(); };
  }, [html]);

  return (
    <iframe
      ref={ref}
      title="Sagar Sarkale résumé"
      srcDoc={html}
      style={{ height }}
      className="block w-full rounded-lg border border-[var(--code-border)] bg-white"
    />
  );
}
