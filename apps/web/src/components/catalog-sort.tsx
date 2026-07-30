'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';

export default function CatalogSort({ currentSort }: { currentSort: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'newest') {
      params.set('sort', value);
    } else {
      params.delete('sort');
    }
    params.delete('page'); // Reset page when sort changes
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort-select" className="text-xs text-slate-500 font-extrabold uppercase tracking-wider hidden sm:inline">Sort by</label>
      <select
        id="sort-select"
        value={currentSort || 'newest'}
        onChange={(e) => handleChange(e.target.value)}
        className="px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-none focus:outline-none focus:ring-2 focus:ring-[#FF5B00] shadow-sm text-[#19284D] font-extrabold transition-all cursor-pointer"
      >
        <option value="newest">Newest First</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
        <option value="duration_asc">Duration: Short to Long</option>
        <option value="duration_desc">Duration: Long to Short</option>
      </select>
    </div>
  );
}
