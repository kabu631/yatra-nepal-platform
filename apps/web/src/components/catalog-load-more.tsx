'use client';

import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** "See more": shows the next batch of results on the same page, keeping the scroll position. */
export default function CatalogLoadMore({ nextCount, remaining }: { nextCount: number; remaining: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function loadMore() {
    const query = new URLSearchParams(params.toString());
    query.set('show', String(nextCount));
    query.delete('page');
    startTransition(() => router.push(`${pathname}?${query.toString()}`, { scroll: false }));
  }

  return (
    <button type="button" onClick={loadMore} disabled={pending} aria-busy={pending} className="btn btn-dark min-w-56">
      {pending ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
          Loading…
        </>
      ) : (
        <>See more ({remaining} more)</>
      )}
    </button>
  );
}
