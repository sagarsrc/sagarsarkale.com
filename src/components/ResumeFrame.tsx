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
      if (!doc?.body) return;
      // The page scrolls, never the frame: no second scrollbar.
      doc.documentElement.style.overflow = 'hidden';
      doc.body.style.overflow = 'hidden';
      const measure = () => setHeight(Math.ceil(doc.body.getBoundingClientRect().height + parseFloat(getComputedStyle(doc.body).marginTop) + parseFloat(getComputedStyle(doc.body).marginBottom)) + 2);
      measure();
      ro?.disconnect();
      ro = new ResizeObserver(measure);
      ro.observe(doc.body);
    };
    frame.addEventListener('load', fit);
    fit();
    return () => { frame.removeEventListener('load', fit); ro?.disconnect(); };
  }, [html]);

  // Print the frame alone: the browser's dialog offers "Save as PDF".
  const print = () => {
    const win = ref.current?.contentWindow;
    if (!win) return;
    const prev = document.title;
    document.title = 'Sagar Sarkale - Resume';
    win.focus();
    win.print();
    document.title = prev;
  };

  return (
    <>
    <div className="mb-4 flex justify-end">
      <button
        type="button"
        onClick={print}
        // Inline styles: globals.css resets button colour and padding outside any layer, which beats utilities.
        style={{ background: 'var(--fg)', color: 'var(--bg)', padding: '0.55rem 1.1rem', borderRadius: '999px' }}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-85"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M8 2v8m-3.5-3.5L8 10l3.5-3.5M2.5 13.5h11" /></svg>
        download PDF
      </button>
    </div>
    <iframe
      ref={ref}
      title="Sagar Sarkale résumé"
      srcDoc={html}
      scrolling="no"
      style={{ height }}
      className="block w-full rounded-lg border border-[var(--code-border)] bg-white"
    />
    </>
  );
}
