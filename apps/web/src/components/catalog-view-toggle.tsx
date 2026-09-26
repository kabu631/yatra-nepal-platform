'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CATALOG_VIEW_COOKIE, type CatalogView } from '@/lib/catalog-view';

const OPTIONS: Array<{ value: CatalogView; label: string; icon: string }> = [
  { value: 'list', label: 'List view', icon: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01' },
  { value: 'grid', label: 'Grid view', icon: 'M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z' },
];

export default function CatalogViewToggle({ view }: { view: CatalogView }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function choose(next: CatalogView) {
    if (next === view) return;
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CATALOG_VIEW_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
    const query = new URLSearchParams(params.toString());
    query.set('view', next);
    router.push(`${pathname}?${query.toString()}`, { scroll: false });
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-[11px] font-extrabold uppercase tracking-[0.16em] text-navy-800/50 sm:inline">View</span>
      <div role="group" aria-label="Results layout" className="flex border border-sand-300 bg-white p-0.5">
        {OPTIONS.map((o) => {
          const active = o.value === view;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => choose(o.value)}
              aria-pressed={active}
              aria-label={o.label}
              title={o.label}
              className={`flex h-10 w-10 items-center justify-center transition-colors ${
                active ? 'bg-navy-800 text-white' : 'text-navy-800/50 hover:text-navy-800'
              }`}
            >
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={o.icon} />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
