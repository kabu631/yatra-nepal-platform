'use client';

import { useMemo, useState } from 'react';
import type { JournalEntry } from '@/lib/journal';
import JournalCard from './journal-card';

/** Category tabs + search over journal entries (all rendered on the server first). */
export default function JournalBrowser({ entries }: { entries: JournalEntry[] }) {
  const categories = useMemo(() => ['All', ...Array.from(new Set(entries.map((e) => e.category)))], [entries]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const shown = entries.filter(
    (e) =>
      (category === 'All' || e.category === category) &&
      (!q || e.title.toLowerCase().includes(q) || e.excerpt.toLowerCase().includes(q) || e.tags.some((t) => t.toLowerCase().includes(q))),
  );

  return (
    <>
      <div className="flex flex-col gap-4 border-b border-sand-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(c)}
              className={`shrink-0 px-4 py-2 text-xs font-bold transition-colors ${
                category === c ? 'bg-navy-800 text-white' : 'text-navy-800/65 hover:bg-sand-100 hover:text-navy-800'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search articles</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search articles…" className="field !py-2.5 pl-10" />
          <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/40" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="M13 13l4 4" />
          </svg>
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-sm text-navy-800/60">No articles match that — try another word or category.</p>
      ) : (
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((entry) => (
            <JournalCard key={entry.slug} entry={entry} />
          ))}
        </div>
      )}
    </>
  );
}
