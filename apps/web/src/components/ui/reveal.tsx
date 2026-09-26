'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

// One observer shared by every <Reveal> on the page.
const onEnter = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

function watch(el: Element, callback: () => void) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        onEnter.get(entry.target)?.();
        observer?.unobserve(entry.target);
        onEnter.delete(entry.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.1 },
  );
  onEnter.set(el, callback);
  observer.observe(el);
  return () => {
    observer?.unobserve(el);
    onEnter.delete(el);
  };
}

interface Props {
  as?: 'div' | 'li' | 'article' | 'section' | 'p';
  variant?: 'up' | 'fade' | 'zoom';
  /** Stagger, in milliseconds. */
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/**
 * Fades its content up as it scrolls into view.
 *
 * The server HTML is always fully visible. After hydrating, an element that is
 * below the fold hides itself (it's off-screen, so nothing flickers) and animates
 * in when reached; anything already on screen is left alone. React owns every
 * attribute involved, so there are no hydration mismatches.
 */
export default function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, className, style, children }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const [pending, setPending] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    setPending(true);
    return watch(el, () => setPending(false));
  }, []);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      data-reveal={variant}
      data-pending={pending ? '' : undefined}
      className={className}
      style={delay ? { ...style, ['--reveal-delay' as string]: `${delay}ms` } : style}
    >
      {children}
    </Tag>
  );
}
