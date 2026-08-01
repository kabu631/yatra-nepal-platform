import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { catalogApi } from '@/lib/api';
import ProductCard from '@/components/product-card';
import CatalogFilters from '@/components/catalog-filters';
import CatalogSort from '@/components/catalog-sort';

const CATEGORY_LABELS: Record<string, string> = {
  TREKKING:          'Trekking',
  EXPEDITION:        'Expeditions',
  ADVENTURE:         'Adventure',
  TOUR_PACKAGE:      'Tour Packages',
  SPIRITUAL_CULTURAL:'Spiritual & Cultural',
  TOUR_TRAVEL:       'Tours & Travel',
  FLIGHT:            'Flights',
  HOTEL:             'Hotels',
  BUS:               'Buses',
};

type SearchParams = {
  q?: string;
  category?: string;
  location?: string;
  minPrice?: string;
  maxPrice?: string;
  minDays?: string;
  maxDays?: string;
  departureFrom?: string;
  departureTo?: string;
  sort?: string;
  page?: string;
};

interface Props {
  searchParams: Promise<SearchParams>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const title = sp.category
    ? `${CATEGORY_LABELS[sp.category] ?? sp.category} in Nepal`
    : 'Explore Tours & Treks in Nepal';
  return { title };
}

function safeInt(val?: string): number | undefined {
  if (!val) return undefined;
  const parsed = parseInt(val, 10);
  return isNaN(parsed) ? undefined : parsed;
}

export default async function CatalogPage({ searchParams }: Props) {
  const sp   = await searchParams;
  const page = Math.max(1, safeInt(sp.page) ?? 1);

  const result = await catalogApi.list({
    q: sp.q,
    category: sp.category,
    location: sp.location,
    minPrice:      safeInt(sp.minPrice),
    maxPrice:      safeInt(sp.maxPrice),
    minDays:       safeInt(sp.minDays),
    maxDays:       safeInt(sp.maxDays),
    departureFrom: sp.departureFrom,
    departureTo:   sp.departureTo,
    sort: sp.sort,
    page,
    limit: 12,
  }).catch(() => ({ data: [] as any[], meta: { page: 1, limit: 12, total: 0, totalPages: 0 } }));

  const { data: products, meta } = result;

  const heading = sp.category ? (CATEGORY_LABELS[sp.category] ?? sp.category) : 'Explore All Experiences';

  // Build a URLSearchParams for pagination links (preserve current filters)
  function pageHref(p: number) {
    const params = new URLSearchParams();
    if (sp.q)             params.set('q', sp.q);
    if (sp.category)      params.set('category', sp.category);
    if (sp.location)      params.set('location', sp.location);
    if (sp.minPrice)      params.set('minPrice', sp.minPrice);
    if (sp.maxPrice)      params.set('maxPrice', sp.maxPrice);
    if (sp.minDays)       params.set('minDays', sp.minDays);
    if (sp.maxDays)       params.set('maxDays', sp.maxDays);
    if (sp.departureFrom) params.set('departureFrom', sp.departureFrom);
    if (sp.departureTo)   params.set('departureTo', sp.departureTo);
    if (sp.sort)          params.set('sort', sp.sort);
    if (p > 1)            params.set('page', String(p));
    const qs = params.toString();
    return `/catalog${qs ? `?${qs}` : ''}`;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Search Bar & Header Area */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-8 pb-6 border-b border-gray-100">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold text-gray-900">{heading}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {meta.total} {meta.total === 1 ? 'experience' : 'experiences'} found
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-center">
          {/* Keyword Search form */}
          <form action="/catalog" method="GET" className="relative flex-1 sm:w-64">
            <input
              type="text"
              name="q"
              defaultValue={sp.q ?? ''}
              placeholder="Search tours..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-none focus:outline-none focus:ring-2 focus:ring-[#FF5B00] shadow-sm text-[#19284D] font-semibold"
            />
            {sp.category && <input type="hidden" name="category" value={sp.category} />}
            {sp.location && <input type="hidden" name="location" value={sp.location} />}
            {sp.minPrice && <input type="hidden" name="minPrice" value={sp.minPrice} />}
            {sp.maxPrice && <input type="hidden" name="maxPrice" value={sp.maxPrice} />}
            {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
              🔍
            </span>
            {sp.q && (
              <Link
                href={(() => {
                  const params = new URLSearchParams();
                  if (sp.category) params.set('category', sp.category);
                  if (sp.location) params.set('location', sp.location);
                  if (sp.minPrice) params.set('minPrice', sp.minPrice);
                  if (sp.maxPrice) params.set('maxPrice', sp.maxPrice);
                  if (sp.sort) params.set('sort', sp.sort);
                  const qs = params.toString();
                  return `/catalog${qs ? `?${qs}` : ''}`;
                })()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </Link>
            )}
          </form>

          {/* Sort dropdown */}
          <Suspense fallback={<div className="w-32 h-8 bg-slate-100 rounded-none animate-pulse" />}>
            <CatalogSort currentSort={sp.sort ?? ''} />
          </Suspense>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filter sidebar */}
        <aside className="lg:w-72 shrink-0">
          <div className="bg-white rounded-none theme-card-shadow border border-slate-200 p-6 lg:sticky lg:top-20">
            <Suspense fallback={<div className="h-96 bg-slate-50 animate-pulse rounded-none" />}>
              <CatalogFilters
                currentCategory={sp.category}
                currentLocation={sp.location}
                currentMinPrice={sp.minPrice}
                currentMaxPrice={sp.maxPrice}
                currentMinDays={sp.minDays}
                currentMaxDays={sp.maxDays}
                currentDepartureFrom={sp.departureFrom}
                currentDepartureTo={sp.departureTo}
              />
            </Suspense>
          </div>
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 bg-white border border-slate-200 rounded-none p-8 text-center">
              <span className="text-6xl mb-4">🔍</span>
              <p className="text-lg font-heading font-bold text-[#19284D]">No results found</p>
              <p className="text-sm text-slate-500 mt-1">Try adjusting your filters or search keywords</p>
              <Link
                href="/catalog"
                className="mt-6 text-xs font-extrabold bg-[#FF5B00] hover:bg-[#e05000] text-white px-6 py-2.5 rounded-none uppercase tracking-wider transition-all"
              >
                Clear all filters
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-10">
                  {page > 1 && (
                    <Link
                      href={pageHref(page - 1)}
                      className="px-4 py-2 rounded-none text-xs font-extrabold bg-white border border-slate-200 text-[#19284D] hover:bg-[#FF5B00] hover:text-white transition-colors uppercase tracking-wider"
                    >
                      ← Prev
                    </Link>
                  )}
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                    <Link
                      key={p}
                      href={pageHref(p)}
                      className={`w-10 h-10 flex items-center justify-center rounded-none text-xs font-extrabold transition-colors ${
                        p === page
                          ? 'bg-[#19284D] text-white border-t-2 border-[#FF5B00]'
                          : 'bg-white border border-slate-200 text-[#19284D] hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </Link>
                  ))}
                  {page < meta.totalPages && (
                    <Link
                      href={pageHref(page + 1)}
                      className="px-4 py-2 rounded-none text-xs font-extrabold bg-white border border-slate-200 text-[#19284D] hover:bg-[#FF5B00] hover:text-white transition-colors uppercase tracking-wider"
                    >
                      Next →
                    </Link>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
