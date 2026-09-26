import { Suspense } from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { catalogApi, type PaginationMeta, type ProductCard as ProductCardType } from '@/lib/api';
import { CATEGORIES, EXPERIENCE_CATEGORIES, isCategory } from '@/lib/categories';
import { CATEGORY_HERO } from '@/lib/imagery';
import { photos } from '@/lib/photos';
import { formatDate } from '@/lib/format';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import ProductCard from '@/components/product-card';
import CatalogFilters from '@/components/catalog-filters';
import StickySidebar from '@/components/sticky-sidebar';
import CatalogSort from '@/components/catalog-sort';
import CatalogViewToggle from '@/components/catalog-view-toggle';
import CatalogLoadMore from '@/components/catalog-load-more';
import { CATALOG_VIEW_COOKIE, resolveCatalogView } from '@/lib/catalog-view';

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
  show?: string;
  view?: string;
};

interface Props {
  searchParams: Promise<SearchParams>;
}

/** Results per batch; "See more" adds another batch, up to what the API returns in one call. */
const PAGE_SIZE = 10;
const MAX_SHOWN = 100;

function safeInt(val?: string): number | undefined {
  if (!val) return undefined;
  const n = parseInt(val, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function safeDate(val?: string): string | undefined {
  return val && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : undefined;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : undefined;
  const info = category ? CATEGORIES[category] : null;
  const filtered = Boolean(sp.q || sp.location || sp.minPrice || sp.maxPrice || sp.minDays || sp.maxDays || sp.departureFrom || sp.departureTo || sp.sort || sp.view || sp.show || (sp.page && sp.page !== '1'));

  return pageMetadata({
    title: sp.q ? `Search: ${sp.q}` : info ? `${info.plural} in Nepal` : 'Tours, treks & experiences in Nepal',
    description: info
      ? `${info.blurb} Compare dates, prices and verified local operators, then book online.`
      : 'Browse treks, expeditions, adventures, cultural tours and safaris across Nepal — compare dates and prices, then book with verified local operators.',
    // Category pages are canonical landing pages; filtered and paged views point at them and stay out of the index.
    path: category ? `/catalog?category=${category}` : '/catalog',
    noIndex: filtered,
  });
}

export default async function CatalogPage({ searchParams }: Props) {
  const sp = await searchParams;
  // How many results to show: grows by PAGE_SIZE with each "See more" (old ?page= links still work).
  const requested = Math.max(safeInt(sp.show) ?? PAGE_SIZE, (safeInt(sp.page) ?? 1) * PAGE_SIZE);
  const shown = Math.min(MAX_SHOWN, Math.ceil(requested / PAGE_SIZE) * PAGE_SIZE);
  const category = isCategory(sp.category) ? sp.category : undefined;
  const info = category ? CATEGORIES[category] : null;
  // List by default (like most travel sites); a saved choice or ?view= switches to grid.
  const view = resolveCatalogView(sp.view, (await cookies()).get(CATALOG_VIEW_COOKIE)?.value);

  const empty: { data: ProductCardType[]; meta: PaginationMeta } = { data: [], meta: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 0 } };
  const { data: products, meta } = await catalogApi
    .list({
      q: sp.q?.trim() || undefined,
      category,
      location: sp.location?.trim() || undefined,
      minPrice: safeInt(sp.minPrice),
      maxPrice: safeInt(sp.maxPrice),
      minDays: safeInt(sp.minDays),
      maxDays: safeInt(sp.maxDays),
      departureFrom: safeDate(sp.departureFrom),
      departureTo: safeDate(sp.departureTo),
      sort: sp.sort,
      page: 1,
      limit: shown,
    })
    .catch(() => empty);

  const heroPhoto = photos[category ? CATEGORY_HERO[category] : 'himalayaSunburst'];

  // Removable chips for every active filter.
  const chips: Array<{ label: string; drop: string[] }> = [
    ...(sp.q ? [{ label: `“${sp.q}”`, drop: ['q'] }] : []),
    ...(sp.location ? [{ label: sp.location, drop: ['location'] }] : []),
    ...(sp.minPrice || sp.maxPrice
      ? [{ label: `NPR ${sp.minPrice ? Math.round(Number(sp.minPrice) / 100).toLocaleString('en-IN') : '0'} – ${sp.maxPrice ? Math.round(Number(sp.maxPrice) / 100).toLocaleString('en-IN') : 'any'}`, drop: ['minPrice', 'maxPrice'] }]
      : []),
    ...(sp.minDays || sp.maxDays ? [{ label: `${sp.minDays ?? 1}${sp.maxDays ? `–${sp.maxDays}` : '+'} days`, drop: ['minDays', 'maxDays'] }] : []),
    ...(safeDate(sp.departureFrom) || safeDate(sp.departureTo)
      ? [{ label: `Departing ${safeDate(sp.departureFrom) ? formatDate(sp.departureFrom!) : '…'} – ${safeDate(sp.departureTo) ? formatDate(sp.departureTo!) : '…'}`, drop: ['departureFrom', 'departureTo'] }]
      : []),
  ];

  function hrefWithout(keys: string[], extra: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && !keys.includes(k) && k !== 'page' && k !== 'show') params.set(k, v);
    for (const [k, v] of Object.entries(extra)) if (v) params.set(k, v);
    const qs = params.toString();
    return `/catalog${qs ? `?${qs}` : ''}`;
  }


  const title = sp.q ? (
    <>Results for <span className="serif-accent text-brand-400">“{sp.q}”</span></>
  ) : info ? (
    <>{info.plural} <span className="serif-accent text-brand-400">in Nepal</span></>
  ) : (
    <>Every <span className="serif-accent text-brand-400">experience</span>, one place</>
  );

  return (
    <>
      <PageHero
        eyebrow={info ? 'Experiences' : 'Explore Nepal'}
        title={title}
        description={info?.blurb ?? 'Treks, expeditions, adventures, culture and safaris — hand-picked with verified local operators.'}
        image={heroPhoto}
        breadcrumbs={[{ name: 'Experiences', href: '/catalog' }, ...(info ? [{ name: info.plural, href: `/catalog?category=${category}` }] : [])]}
      >
        <form action="/catalog" method="GET" role="search" className="flex max-w-2xl bg-white p-1.5 shadow-lift">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="catalog-q" className="sr-only">Search trips</label>
          <input id="catalog-q" name="q" maxLength={100} defaultValue={sp.q ?? ''} placeholder="Search Everest, paragliding, Chitwan…" className="min-w-0 flex-1 px-4 text-sm font-semibold text-navy-800 placeholder:text-navy-800/40 focus:outline-none" />
          <button type="submit" className="btn btn-primary !px-5 !py-3">Search</button>
        </form>
        <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
          {EXPERIENCE_CATEGORIES.map((key) => (
            <Link
              key={key}
              href={`/catalog?category=${key}`}
              className={`shrink-0 border px-3.5 py-1.5 text-xs font-bold backdrop-blur-sm transition-colors ${
                key === category ? 'border-brand-500 bg-brand-500 text-white' : 'border-white/30 text-white/85 hover:border-white hover:text-white'
              }`}
            >
              {CATEGORIES[key].plural}
            </Link>
          ))}
        </div>
      </PageHero>

      <div className="container-x grid gap-10 py-12 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12 lg:py-16">
        <StickySidebar aria-label="Filters" className="lg:sticky lg:top-28 lg:self-start">
          <Suspense fallback={<div className="h-96 skeleton" />}>
            <CatalogFilters activeCount={chips.length + (category ? 1 : 0)} />
          </Suspense>
        </StickySidebar>

        <section aria-labelledby="results-heading" className="min-w-0">
          <div className="flex flex-col gap-4 border-b border-sand-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="results-heading" className="text-sm font-bold text-navy-800/70">
              <span className="text-2xl font-extrabold text-navy-800">{meta.total}</span> {meta.total === 1 ? 'experience' : 'experiences'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
              <Suspense fallback={<div className="h-11 w-48 skeleton" />}>
                <CatalogSort />
              </Suspense>
              <Suspense fallback={<div className="h-11 w-28 skeleton" />}>
                <CatalogViewToggle view={view} />
              </Suspense>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <Link key={chip.label} href={hrefWithout(chip.drop)} className="group inline-flex items-center gap-2 border border-sand-300 bg-white px-3 py-1.5 text-xs font-bold text-navy-800 hover:border-brand-500">
                  {chip.label}
                  <span className="text-navy-800/40 group-hover:text-brand-600" aria-hidden="true">✕</span>
                  <span className="sr-only">Remove filter</span>
                </Link>
              ))}
              <Link href={category ? `/catalog?category=${category}` : '/catalog'} className="text-xs font-bold text-brand-600 hover:underline">
                Clear all
              </Link>
            </div>
          )}

          {products.length === 0 ? (
            <div className="mt-10 border border-dashed border-sand-300 bg-white px-6 py-16 text-center">
              <p className="font-display text-3xl italic text-brand-500">Nothing here — yet.</p>
              <p className="mx-auto mt-3 max-w-md text-sm text-navy-800/60">
                No trips match these filters. Try widening your dates or budget, or tell us what you have in mind and we&apos;ll put it together.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/catalog" className="btn btn-dark">See all trips</Link>
                <Link href="/contact?subject=Custom%20Trek" className="btn btn-outline">Plan a custom trip</Link>
              </div>
            </div>
          ) : view === 'list' ? (
            <div className="mt-8 space-y-5">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} layout="list" priority={i < 2} sizes="(min-width: 1280px) 20rem, (min-width: 640px) 18rem, 100vw" />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 3} sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" />
              ))}
            </div>
          )}

          {products.length > 0 && (
            <div className="mt-12 flex flex-col items-center gap-3">
              <p className="text-xs font-semibold text-navy-800/50">
                Showing {products.length} of {meta.total} {meta.total === 1 ? 'experience' : 'experiences'}
              </p>
              {products.length < meta.total &&
                (shown < MAX_SHOWN ? (
                  <Suspense fallback={null}>
                    <CatalogLoadMore nextCount={shown + PAGE_SIZE} remaining={Math.min(PAGE_SIZE, meta.total - products.length)} />
                  </Suspense>
                ) : (
                  <p className="text-sm text-navy-800/60">Narrow your search with the filters to see the rest.</p>
                ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
