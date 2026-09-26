'use client';

import Image, { type StaticImageData } from 'next/image';
import { useCallback, useEffect, useState } from 'react';

export interface GalleryPhoto {
  src: StaticImageData;
  alt: string;
  credit: string;
  category: string;
}

export default function GalleryGrid({ items, categories }: { items: GalleryPhoto[]; categories: string[] }) {
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState<number | null>(null);
  const shown = category === 'All' ? items : items.filter((i) => i.category === category);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + shown.length) % shown.length)), [shown.length]);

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

  const current = open !== null ? shown[open] : null;

  return (
    <>
      <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter photos">
        {['All', ...categories].map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={category === c}
            onClick={() => setCategory(c)}
            className={`shrink-0 px-4 py-2 text-xs font-bold transition-colors ${category === c ? 'bg-navy-800 text-white' : 'text-navy-800/65 hover:bg-sand-100 hover:text-navy-800'}`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-8 columns-1 gap-4 sm:columns-2 lg:columns-3">
        {shown.map((item, i) => (
          <button
            key={item.alt}
            type="button"
            onClick={() => setOpen(i)}
            className="zoom-parent group relative mb-4 block w-full overflow-hidden break-inside-avoid bg-navy-800 text-left"
            aria-label={`View photo: ${item.alt}`}
          >
            <Image
              src={item.src}
              alt={item.alt}
              placeholder="blur"
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="zoom-img h-auto w-full"
            />
            <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-navy-950/85 to-transparent p-4 pt-10 text-white opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
              <span className="block text-sm font-bold">{item.alt}</span>
              <span className="mt-0.5 block text-[11px] text-white/60">Photo · {item.credit}</span>
            </span>
          </button>
        ))}
      </div>

      {current && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-navy-950/95">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-white/80 sm:px-6">
            <p className="min-w-0 truncate text-sm font-semibold">
              {current.alt} <span className="text-white/45">· {current.credit}</span>
            </p>
            <button type="button" onClick={close} className="shrink-0 p-2 hover:text-white" aria-label="Close photo viewer" autoFocus>
              <svg className="h-6 w-6" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
          <div className="relative flex-1">
            <Image key={current.alt} src={current.src} alt={current.alt} fill sizes="100vw" placeholder="blur" className="object-contain" />
          </div>
          <div className="flex items-center justify-center gap-3 py-4">
            <button type="button" onClick={() => step(-1)} className="btn btn-ghost-light !px-4" aria-label="Previous photo">←</button>
            <span className="text-xs font-bold text-white/60">{(open ?? 0) + 1} / {shown.length}</span>
            <button type="button" onClick={() => step(1)} className="btn btn-ghost-light !px-4" aria-label="Next photo">→</button>
          </div>
        </div>
      )}
    </>
  );
}
