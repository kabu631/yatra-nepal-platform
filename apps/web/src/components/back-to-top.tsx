'use client';

import { useEffect, useState } from 'react';

/**
 * Floating "back to top" button, shown once the visitor has scrolled past the
 * first screen. Smoothness comes from the global scroll-behavior rule, so
 * reduced-motion visitors get an instant jump.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0 })}
      aria-label="Back to top"
      title="Back to top"
      className={`back-to-top fixed bottom-4 right-4 z-30 flex h-12 w-12 items-center justify-center bg-brand-500 text-white shadow-lift transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-600 sm:bottom-6 sm:right-6 ${
        visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-3 opacity-0'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
      </svg>
    </button>
  );
}
