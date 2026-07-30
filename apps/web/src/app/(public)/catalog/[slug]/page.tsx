import { cache } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { catalogApi } from '@/lib/api';
import BookingWidget from '@/components/booking-widget';
import HeroPrice from '@/components/hero-price';
import LocalizedPrice from '@/components/localized-price';
import ReviewSection from '@/components/review-section';
import ItinerarySection from '@/components/itinerary-section';

// cache() deduplicates the fetch between generateMetadata and the page render
const getProduct = cache((slug: string) => catalogApi.getBySlug(slug).catch(() => null));

const CATEGORY_STYLES: Record<string, {
  gradient: string; label: string;
  durationLabel: string; groupLabel: string; priceUnit: string; highlightsLabel: string;
  bookingLabel: string;
}> = {
  TREKKING:          { gradient: 'from-green-700 to-green-900',   label: 'Trekking',            durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Trip highlights',    bookingLabel: 'Available departures' },
  EXPEDITION:        { gradient: 'from-purple-700 to-purple-900', label: 'Expedition',          durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Expedition details', bookingLabel: 'Available departures' },
  ADVENTURE:         { gradient: 'from-orange-500 to-red-700',    label: 'Adventure',           durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Activity highlights',bookingLabel: 'Available dates'      },
  TOUR_PACKAGE:      { gradient: 'from-blue-600 to-blue-900',     label: 'Tour Package',        durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'What\'s included',   bookingLabel: 'Available departures' },
  SPIRITUAL_CULTURAL:{ gradient: 'from-amber-600 to-orange-700',  label: 'Spiritual & Cultural',durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Tour highlights',    bookingLabel: 'Available dates'      },
  TOUR_TRAVEL:       { gradient: 'from-teal-500 to-cyan-700',     label: 'Tours & Travel',      durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Tour highlights',    bookingLabel: 'Available dates'      },
  FLIGHT:            { gradient: 'from-sky-500 to-blue-700',      label: 'Flight',             durationLabel: 'h flight',   groupLabel: 'Total seats',    priceUnit: 'per seat',    highlightsLabel: 'Flight details',     bookingLabel: 'Available flights'    },
  HOTEL:             { gradient: 'from-rose-500 to-pink-700',     label: 'Hotel',              durationLabel: 'night min',  groupLabel: 'Max guests',     priceUnit: 'per night',   highlightsLabel: 'Amenities & features',bookingLabel: 'Availability'        },
  BUS:               { gradient: 'from-indigo-500 to-violet-700', label: 'Bus Route',          durationLabel: 'h journey',  groupLabel: 'Total seats',    priceUnit: 'per seat',    highlightsLabel: 'Route & bus details',bookingLabel: 'Available departures' },
};
const FALLBACK = { gradient: 'from-gray-600 to-gray-800', label: 'Experience', durationLabel: 'days', groupLabel: 'Max group', priceUnit: '', highlightsLabel: 'Highlights', bookingLabel: 'Availability' };

interface Props {
  params: Promise<{ slug: string }>;
}

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://yatranepal.com';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Tour not found' };

  const description = product.description.slice(0, 160);
  const url         = `${BASE}/catalog/${slug}`;
  const image       = product.images?.[0] ?? `${BASE}/og-default.jpg`;

  return {
    title:       product.title,
    description,
    alternates:  { canonical: url },
    openGraph: {
      type:        'website',
      url,
      title:       product.title,
      description,
      siteName:    'Yatra Nepal',
      images:      [{ url: image, width: 1200, height: 630, alt: product.title }],
    },
    twitter: {
      card:        'summary_large_image',
      title:       product.title,
      description,
      images:      [image],
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const style = CATEGORY_STYLES[product.category] ?? FALLBACK;

  const priceAmount = product.priceAmount / 100;
  const jsonLd = {
    '@context':   'https://schema.org',
    '@type':      'Product',
    name:         product.title,
    description:  product.description.slice(0, 300),
    image:        product.images ?? [],
    url:          `${BASE}/catalog/${product.slug}`,
    offers: {
      '@type':       'Offer',
      priceCurrency: product.priceCurrency,
      price:         priceAmount,
      availability:  'https://schema.org/InStock',
      url:           `${BASE}/catalog/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* ── Hero ── */}
      <div className={`bg-gradient-to-br ${style.gradient} text-white`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          {/* Breadcrumb */}
          <nav className="text-sm text-white/60 mb-6 flex items-center gap-2">
            <Link href="/catalog" className="hover:text-white">Catalog</Link>
            <span>/</span>
            <span className="text-white/80">{style.label}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-none mb-3">
                {style.label}
              </span>
              <h1 className="text-xl sm:text-3xl md:text-5xl font-extrabold leading-tight mb-3">
                {product.title}
              </h1>
              <p className="text-white/80 flex items-center gap-1.5 text-sm uppercase tracking-wider font-medium">
                <svg className="w-4 h-4 text-[#FF5B00]" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
                <span>{product.location}</span>
              </p>
            </div>

            {/* Key stats strip */}
            <div className="flex flex-wrap gap-4 md:text-right">
              <div className="bg-white/10 rounded-none px-4 py-3 border border-white/10">
                <p className="text-xs text-white/60 mb-0.5">{product.category === 'HOTEL' ? 'Min stay' : product.category === 'BUS' ? 'Journey' : 'Duration'}</p>
                <p className="font-bold">{product.durationDays} {style.durationLabel}</p>
              </div>
              <div className="bg-white/10 rounded-none px-4 py-3 border border-white/10">
                <p className="text-xs text-white/60 mb-0.5">{style.groupLabel}</p>
                <p className="font-bold">{product.maxGroupSize} {product.category === 'BUS' || product.category === 'FLIGHT' ? 'seats' : product.category === 'HOTEL' ? 'guests' : 'people'}</p>
              </div>
              <HeroPrice
                priceAmount={product.priceAmount}
                priceCurrency={product.priceCurrency}
                foreignPriceAmount={product.foreignPriceAmount ?? null}
                priceUnit={style.priceUnit}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-10">
          {/* Left column: description + highlights */}
          <div className="flex-1 min-w-0 space-y-8">
            {/* About */}
            <section>
              <h2 className="text-xl font-bold text-[#19284D] mb-3">
                {product.category === 'HOTEL' ? 'About this property' : product.category === 'BUS' ? 'About this route' : 'About this experience'}
              </h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>
            </section>

            {/* Highlights */}
            {product.highlights.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-[#19284D] mb-3">{style.highlightsLabel}</h2>
                <ul className="space-y-2">
                  {product.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
                      <span className="text-[#FF5B00] font-bold mt-0.5 shrink-0">✓</span>
                      {h}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* ── Complete your trip ── shown for core tour categories */}
            {product.crossSells && product.crossSells.length > 0 && (
              <section className="bg-[#FFF4EE] rounded-none p-5 border border-[#FF5B00]/20">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-base font-extrabold text-[#19284D] uppercase tracking-wider">Complete your trip</h2>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  These are often added together with this package. Select them when you book.
                </p>
                <div className="space-y-3">
                  {product.crossSells.map((cs) => {
                    const departure = cs.departures[0];
                    const price = departure?.priceAmount ?? cs.priceAmount;
                    const cur = departure?.priceAmount != null ? departure.priceCurrency : cs.priceCurrency;
                    const foreign = departure?.foreignPriceAmount ?? cs.foreignPriceAmount;
                    return (
                      <Link
                        key={cs.id}
                        href={`/catalog/${cs.slug}`}
                        className="flex items-center gap-3 p-3 bg-white rounded-none border border-slate-200 hover:border-[#FF5B00] transition-all group"
                      >
                        <div className="w-12 h-12 rounded-none overflow-hidden shrink-0 bg-[#19284D] flex items-center justify-center">
                          {cs.images[0]
                            ? <img src={cs.images[0]} alt={cs.title} className="w-full h-full object-cover" />
                            : <svg className="w-6 h-6 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF5B00]">{cs.category.replace(/_/g, ' ')}</p>
                          <p className="text-sm font-semibold text-[#19284D] group-hover:text-[#FF5B00] transition-colors line-clamp-1">{cs.title}</p>
                          <p className="text-xs text-slate-500">{cs.location}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-extrabold text-[#19284D]">
                            <LocalizedPrice localAmount={price} localCurrency={cur} foreignAmount={foreign} />
                          </p>
                          <p className="text-[10px] text-[#FF5B00] font-extrabold uppercase tracking-wider mt-0.5">+ Add when booking →</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

          </div>

          {/* Right column: booking widget */}
          <aside className="lg:w-72 shrink-0">
            <div className="bg-white rounded-none theme-card-shadow border border-slate-200 p-5 sticky top-20">
              <BookingWidget
                slug={product.slug}
                category={product.category}
                priceAmount={product.priceAmount}
                priceCurrency={product.priceCurrency}
                foreignPriceAmount={product.foreignPriceAmount ?? null}
                priceUnit={style.priceUnit}
              />
            </div>
          </aside>
        </div>
      </div>

      {/* ── Itinerary ── */}
      <ItinerarySection packageId={product.id} />

      {/* ── Reviews ── */}
      <ReviewSection packageId={product.id} />

      {/* ── People also love this ── */}
      {product.similar && product.similar.length > 0 && (
        <div className="border-t border-slate-200 bg-slate-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FF5B00] mb-1">Recommended for you</p>
                <h2 className="text-xl sm:text-2xl font-heading font-bold text-[#19284D]">People also love</h2>
                <p className="text-sm text-slate-500 mt-0.5">Other Nepal experiences worth exploring</p>
              </div>
              <Link href={`/catalog?category=${product.category}`} className="hidden sm:block text-sm font-extrabold text-[#FF5B00] hover:underline whitespace-nowrap uppercase tracking-wider">
                See all →
              </Link>
            </div>

            {/* Horizontal scroll on mobile, grid on desktop */}
            <div className="flex gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:overflow-visible sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory sm:snap-none">
              {product.similar.map((s) => {
                const departure = s.departures[0];
                const price = departure?.priceAmount ?? s.priceAmount;
                const cur = departure?.priceAmount != null ? departure.priceCurrency : s.priceCurrency;
                const foreign = departure?.foreignPriceAmount ?? s.foreignPriceAmount;
                const GRADIENT: Record<string, string> = {
                  TREKKING: 'from-green-700 to-green-900', EXPEDITION: 'from-purple-700 to-purple-900',
                  ADVENTURE: 'from-orange-500 to-red-700', HOTEL: 'from-rose-500 to-pink-700',
                  BUS: 'from-indigo-500 to-violet-700', FLIGHT: 'from-sky-500 to-blue-700',
                  TOUR_PACKAGE: 'from-blue-600 to-blue-900', SPIRITUAL_CULTURAL: 'from-amber-600 to-orange-700',
                  TOUR_TRAVEL: 'from-teal-500 to-cyan-700',
                };
                const grad = GRADIENT[s.category] ?? 'from-slate-600 to-slate-800';

                return (
                  <Link
                    key={s.id}
                    href={`/catalog/${s.slug}`}
                    className="group flex-none w-64 sm:w-auto bg-white rounded-none theme-card-shadow border border-slate-200 overflow-hidden theme-card-hover transition-all snap-start"
                  >
                    {/* Image */}
                    <div className={`relative h-36 bg-gradient-to-br ${grad} flex items-center justify-center`}>
                      {s.images[0]
                        ? <img src={s.images[0]} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        : <svg className="w-10 h-10 text-[#FF5B00]/70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      }
                      <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-[#19284D]/80 to-transparent" />
                      <span className="absolute bottom-2 left-3 text-white text-xs font-extrabold uppercase tracking-wider">
                        {s.durationDays}d
                      </span>
                    </div>
                    {/* Content */}
                    <div className="p-4">
                      <p className="font-heading font-bold text-[#19284D] group-hover:text-[#FF5B00] transition-colors line-clamp-2 text-sm leading-snug mb-1">
                        {s.title}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mb-3 uppercase tracking-wider font-medium">
                        <svg className="w-3 h-3 text-[#FF5B00] shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                        </svg>
                        <span className="truncate">{s.location}</span>
                      </p>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">From</p>
                          <p className="text-sm font-extrabold text-[#19284D]">
                            <LocalizedPrice localAmount={price} localCurrency={cur} foreignAmount={foreign} />
                          </p>
                        </div>
                        <span className="text-xs text-[#FF5B00] font-extrabold group-hover:underline uppercase tracking-wider">View →</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <Link href={`/catalog?category=${product.category}`} className="sm:hidden mt-5 block text-center text-sm font-extrabold text-[#FF5B00] hover:underline uppercase tracking-wider">
              See all similar →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
