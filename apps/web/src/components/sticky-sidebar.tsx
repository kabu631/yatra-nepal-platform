'use client';

import { useEffect, useRef, type HTMLAttributes } from 'react';

/** Space kept between the sidebar's bottom edge and the bottom of the window. */
const GAP_BELOW = 24;

/**
 * A desktop sidebar that never hides its own bottom. It sticks below the header
 * (the `lg:top-*` class sets that offset), but while it is taller than the window
 * it scrolls along with the page until its last control is in view and holds
 * there; scrolling back up, it moves with the page until its top is back in view.
 * Below the lg breakpoint it is left alone.
 */
export default function StickySidebar({ className = '', children, ...rest }: HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    let offset = 0;
    let top = 0;
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!desktop.matches) return;
      const y = window.scrollY;
      const lowest = Math.min(offset, window.innerHeight - el.offsetHeight - GAP_BELOW);
      top = Math.min(offset, Math.max(lowest, top - (y - lastY)));
      lastY = y;
      el.style.top = `${top}px`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Read the offset from the CSS class, so the class stays the single source of truth.
    const measure = () => {
      el.style.top = '';
      if (!desktop.matches) return;
      offset = parseFloat(getComputedStyle(el).top) || 0;
      top = offset;
      lastY = window.scrollY;
      update();
    };

    measure();
    const resize = new ResizeObserver(schedule);
    resize.observe(el);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    desktop.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      desktop.removeEventListener('change', measure);
      el.style.top = '';
    };
  }, []);

  return (
    <aside ref={ref} className={className} {...rest}>
      {children}
    </aside>
  );
}
