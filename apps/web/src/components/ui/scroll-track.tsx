'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';

/**
 * An always-visible horizontal scrollbar for a sideways-scrolling strip.
 * Phones fade native scrollbars out (and CSS can't stop that), so the strip's
 * own scrollbar is hidden and this track shows how much more there is to see.
 * The thumb can be dragged and the track tapped; it only appears while the
 * strip actually overflows. Decorative for assistive tech: the strip itself
 * stays scrollable by touch, trackpad and keyboard focus.
 */
export default function ScrollTrack({ target, className = '' }: { target: RefObject<HTMLElement | null>; className?: string }) {
  const [view, setView] = useState({ ratio: 1, offset: 0 });
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () =>
      setView({ ratio: el.scrollWidth ? el.clientWidth / el.scrollWidth : 1, offset: el.scrollWidth ? el.scrollLeft / el.scrollWidth : 0 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      resize.disconnect();
    };
  }, [target]);

  if (view.ratio >= 0.995) return null;

  /** Pixels of content per pixel of track. */
  const scale = () => {
    const el = target.current;
    const width = track.current?.clientWidth ?? 1;
    return el ? el.scrollWidth / width : 1;
  };

  function startDrag(e: ReactPointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, left: target.current?.scrollLeft ?? 0 };
  }
  function moveDrag(e: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current || !target.current) return;
    target.current.scrollLeft = drag.current.left + (e.clientX - drag.current.x) * scale();
  }
  function jump(e: ReactPointerEvent<HTMLDivElement>) {
    const el = target.current;
    const bounds = track.current?.getBoundingClientRect();
    if (!el || !bounds) return;
    // Centre the view on the tapped point.
    const fraction = (e.clientX - bounds.left) / bounds.width;
    el.scrollTo({ left: fraction * el.scrollWidth - el.clientWidth / 2, behavior: 'smooth' });
  }

  return (
    <div
      ref={track}
      aria-hidden="true"
      onPointerDown={jump}
      className={`relative h-1.5 cursor-pointer touch-none bg-navy-950/45 backdrop-blur-sm ${className}`}
    >
      <div
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        className="absolute inset-y-0 left-0 cursor-grab bg-brand-500 active:cursor-grabbing"
        style={{ width: `${view.ratio * 100}%`, transform: `translateX(${(view.offset / view.ratio) * 100}%)` }}
      />
    </div>
  );
}
