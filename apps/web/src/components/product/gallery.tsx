'use client';

import { type StaticImageData } from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import SmartImage from '../ui/smart-image';

export interface GalleryImage {
  src: string | StaticImageData;
  alt: string;
}

/**
 * Photo mosaic with a full-screen lightbox (arrow keys, Escape, swipe-free buttons).
 * Rendered only when a product has several photos of its own.
 */
export default function Gallery({ images, fallback }: { images: GalleryImage[]; fallback: StaticImageData }) {
  const [open, setOpen] = useState<number | null>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + images.length) % images.length)), [images.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, close, step]);

  if (images.length < 2) return null;
  const shown = images.slice(0, 5);
  // Cell spans per photo count, so the mosaic never leaves gaps.
  const spans: Record<number, string[]> = {
    2: ['col-span-2 row-span-2', 'col-span-2 row-span-2'],
    3: ['col-span-2 row-span-2', 'col-span-2', 'col-span-2'],
    4: ['col-span-2 row-span-2', 'col-span-2', 'col-span-1', 'col-span-1'],
    5: ['col-span-2 row-span-2', 'col-span-1', 'col-span-1', 'col-span-1', 'col-span-1'],
  };
  const layout = spans[shown.length];

  return (
    <section aria-label="Photos">
      <div className="grid h-64 grid-cols-4 grid-rows-2 gap-2 sm:h-96">
        {shown.map((img, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(i)}
            className={`zoom-parent group relative overflow-hidden bg-navy-800 ${layout[i]}`}
            aria-label={`Open photo ${i + 1} of ${images.length}`}
          >
            <SmartImage src={img.src} fallback={fallback} alt={img.alt} fill sizes={i === 0 ? '(min-width: 1024px) 33vw, 50vw' : '(min-width: 1024px) 17vw, 25vw'} className="zoom-img object-cover" />
            {i === shown.length - 1 && images.length > shown.length && (
              <span className="absolute inset-0 flex items-center justify-center bg-navy-950/60 text-sm font-extrabold text-white">
                +{images.length - shown.length} more
              </span>
            )}
          </button>
        ))}
      </div>

      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-navy-950/95">
          <div className="flex items-center justify-between px-4 py-3 text-sm font-bold text-white/80 sm:px-6">
            <span>
              {open + 1} / {images.length}
            </span>
            <button type="button" onClick={close} className="p-2 hover:text-white" aria-label="Close photo viewer" autoFocus>
              <svg className="h-6 w-6" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
          <div className="relative flex-1">
            <SmartImage key={open} src={images[open].src} fallback={fallback} alt={images[open].alt} fill sizes="100vw" className="object-contain" />
          </div>
          <div className="flex items-center justify-center gap-3 py-4">
            <button type="button" onClick={() => step(-1)} className="btn btn-ghost-light !px-4" aria-label="Previous photo">←</button>
            <button type="button" onClick={() => step(1)} className="btn btn-ghost-light !px-4" aria-label="Next photo">→</button>
          </div>
        </div>
      )}
    </section>
  );
}
