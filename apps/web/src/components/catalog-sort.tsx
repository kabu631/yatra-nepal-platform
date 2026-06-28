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
      <label htmlFor="sort-select" className="text-xs text-gray-500 font-medium hidden sm:inline">Sort by</label>
      <select
        id="sort-select"
        value={currentSort || 'newest'}
        onChange={(e) => handleChange(e.target.value)}
        className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 shadow-sm text-gray-700 font-medium transition-shadow cursor-pointer"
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
