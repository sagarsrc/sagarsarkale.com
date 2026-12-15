'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Maximize, Minus, Plus, X } from 'lucide-react';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

export function DiagramZoom() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const galleryItemsRef = useRef<HTMLElement[]>([]);
  const fitPreviewRef = useRef<() => void>(() => undefined);
  const zoomRef = useRef(MIN_ZOOM);
  const openVisualRef = useRef<(visual: HTMLElement) => void>(() => undefined);
  const panRef = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [title, setTitle] = useState('Diagram preview');
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  useEffect(() => {
    const diagrams = Array.from(document.querySelectorAll<HTMLElement>('.mermaid-diagram, .diagram-zoom-source, .phone-gallery-item'));
    const galleryItems = Array.from(document.querySelectorAll<HTMLElement>('.phone-gallery-item'));
    galleryItemsRef.current = galleryItems;

    // Size against the actual preview viewport, including short landscape windows.
    const fitPreview = () => {
      const stage = stageRef.current;
      const preview = stage?.querySelector<SVGSVGElement | HTMLImageElement>('.diagram-zoom-media');
      const canvas = stage?.firstElementChild as HTMLElement | null;
      if (!stage || !preview || !canvas || !dialogRef.current?.open) return;
      const style = getComputedStyle(stage);
      const width = Math.max(1, stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
      const height = Math.max(1, stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
      const naturalWidth = preview instanceof HTMLImageElement ? preview.naturalWidth : preview.viewBox.baseVal.width;
      const naturalHeight = preview instanceof HTMLImageElement ? preview.naturalHeight : preview.viewBox.baseVal.height;
      if (!naturalWidth || !naturalHeight) return;
      const scale = Math.min(width / naturalWidth, height / naturalHeight) * zoomRef.current;
      // Round down: subpixel overflow must not toggle scrollbars at the fit boundary.
      const mediaWidth = Math.floor(naturalWidth * scale);
      const mediaHeight = Math.floor(naturalHeight * scale);
      preview.style.setProperty('width', `${mediaWidth}px`, 'important');
      preview.style.setProperty('height', `${mediaHeight}px`, 'important');
      canvas.style.width = `${Math.max(width, mediaWidth)}px`;
      canvas.style.height = `${Math.max(height, mediaHeight)}px`;
    };
    fitPreviewRef.current = fitPreview;
    const observer = new ResizeObserver(fitPreview);
    if (stageRef.current) observer.observe(stageRef.current);

    const openDiagram = (diagram: HTMLElement) => {
      const dialog = dialogRef.current;
      const stage = stageRef.current;
      const media = diagram.querySelector('svg, img');
      if (!dialog || !stage || !media) return;

      const preview = media.cloneNode(true) as SVGElement | HTMLImageElement;
      preview.classList.add('diagram-zoom-media');
      preview.removeAttribute('width');
      preview.removeAttribute('height');
      if (preview instanceof HTMLImageElement) {
        preview.draggable = false;
        preview.loading = 'eager';
        preview.addEventListener('load', fitPreview, { once: true });
      }
      const caption = diagram.querySelector('figcaption, .phone-gallery-item-caption')?.textContent?.trim();
      let heading = diagram.previousElementSibling;
      while (heading && !heading.matches('h1, h2, h3, h4') && !/^Figure \d+:/i.test(heading.textContent?.trim() || '')) {
        heading = heading.previousElementSibling;
      }
      setTitle(heading?.textContent?.trim() || caption?.split(/[.:]/)[0] || 'Image preview');
      const index = galleryItems.indexOf(diagram);
      setGalleryIndex(index >= 0 ? index : null);
      const canvas = document.createElement('div');
      canvas.className = 'diagram-zoom-canvas';
      canvas.append(preview);
      stage.replaceChildren(canvas);
      zoomRef.current = MIN_ZOOM;
      stage.dataset.zoomed = 'false';
      setZoom(MIN_ZOOM);
      if (!dialog.open) dialog.showModal();
      fitPreview();
      stage.scrollTo({ top: 0, left: 0 });
    };
    openVisualRef.current = openDiagram;

    const cleanups = diagrams.map((diagram) => {
      diagram.setAttribute('role', 'button');
      diagram.setAttribute('tabindex', '0');
      diagram.setAttribute('aria-label', 'Open visual at larger size');
      diagram.setAttribute('title', 'Open visual at larger size');

      const onClick = (event: MouseEvent) => {
        event.preventDefault();
        openDiagram(diagram);
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDiagram(diagram);
        }
      };

      diagram.addEventListener('click', onClick);
      diagram.addEventListener('keydown', onKeyDown);
      return () => {
        diagram.removeEventListener('click', onClick);
        diagram.removeEventListener('keydown', onKeyDown);
      };
    });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      observer.disconnect();
      fitPreviewRef.current = () => undefined;
      galleryItemsRef.current = [];
      openVisualRef.current = () => undefined;
    };
  }, []);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    zoomRef.current = zoom;
    stage.dataset.zoomed = zoom > MIN_ZOOM ? 'true' : 'false';
    fitPreviewRef.current();
    // Resize and recenter before paint. No queued scroll animations competing with resize.
    // Read the browser's real range; reserved scrollbar gutters affect scrollWidth.
    if (zoom === MIN_ZOOM) {
      stage.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    } else {
      stage.scrollTo({ left: stage.scrollWidth, top: stage.scrollHeight, behavior: 'instant' });
      stage.scrollTo({ left: stage.scrollLeft / 2, top: stage.scrollTop / 2, behavior: 'instant' });
    }
  }, [zoom]);

  const close = () => dialogRef.current?.close();
  const openGalleryItem = (index: number) => {
    const item = galleryItemsRef.current[index];
    if (item) openVisualRef.current(item);
  };

  return (
    <dialog
      ref={dialogRef}
      className="diagram-zoom-dialog"
      aria-labelledby="diagram-zoom-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (event.key === '+' || event.key === '=') {
          event.preventDefault();
          setZoom((value) => Math.min(MAX_ZOOM, value + ZOOM_STEP));
        }
        if (event.key === '-') {
          event.preventDefault();
          setZoom((value) => Math.max(MIN_ZOOM, value - ZOOM_STEP));
        }
        if (event.key === '0') {
          event.preventDefault();
          setZoom(MIN_ZOOM);
        }
        if (galleryIndex === null) return;
        if (event.key === 'ArrowLeft' && galleryIndex > 0) {
          event.preventDefault();
          openGalleryItem(galleryIndex - 1);
        }
        if (event.key === 'ArrowRight' && galleryIndex < galleryItemsRef.current.length - 1) {
          event.preventDefault();
          openGalleryItem(galleryIndex + 1);
        }
      }}
      onClose={() => {
        stageRef.current?.replaceChildren();
        panRef.current = null;
        setGalleryIndex(null);
        setZoom(MIN_ZOOM);
      }}
    >
      <div className="diagram-zoom-toolbar">
        <p id="diagram-zoom-title" className="diagram-zoom-title">{title}</p>
        <div className="diagram-zoom-actions">
          {galleryIndex !== null && (
            <>
              <button
                type="button"
                onClick={() => openGalleryItem(galleryIndex - 1)}
                disabled={galleryIndex <= 0}
                aria-label="Previous image"
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => openGalleryItem(galleryIndex + 1)}
                disabled={galleryIndex >= galleryItemsRef.current.length - 1}
                aria-label="Next image"
              >
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setZoom((value) => Math.max(MIN_ZOOM, value - ZOOM_STEP))}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <span aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((value) => Math.min(MAX_ZOOM, value + ZOOM_STEP))}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
          >
            <Plus size={18} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setZoom(MIN_ZOOM)} disabled={zoom === MIN_ZOOM} aria-label="Fit image to window" title="Fit image to window">
            <Maximize size={18} aria-hidden="true" />
          </button>
          <button type="button" onClick={close} aria-label="Close diagram preview" title="Close (Esc)"><X size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div
        ref={stageRef}
        className="diagram-zoom-stage"
        onPointerDown={(event) => {
          if (zoom <= MIN_ZOOM) return;
          const stage = event.currentTarget;
          panRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            left: stage.scrollLeft,
            top: stage.scrollTop,
          };
          stage.dataset.dragging = 'true';
          stage.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const pan = panRef.current;
          if (!pan || pan.pointerId !== event.pointerId) return;
          const stage = event.currentTarget;
          stage.scrollLeft = pan.left - (event.clientX - pan.x);
          stage.scrollTop = pan.top - (event.clientY - pan.y);
        }}
        onPointerUp={(event) => {
          if (panRef.current?.pointerId !== event.pointerId) return;
          panRef.current = null;
          delete event.currentTarget.dataset.dragging;
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={(event) => {
          panRef.current = null;
          delete event.currentTarget.dataset.dragging;
        }}
      />
    </dialog>
  );
}
