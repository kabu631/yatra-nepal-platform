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
  gradient: string; emoji: string; label: string;
  durationLabel: string; groupLabel: string; priceUnit: string; highlightsLabel: string;
  bookingLabel: string;
}> = {
  TREKKING:          { gradient: 'from-green-700 to-green-900',   emoji: '🥾', label: 'Trekking',            durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Trip highlights',    bookingLabel: 'Available departures' },
  EXPEDITION:        { gradient: 'from-purple-700 to-purple-900', emoji: '⛰️', label: 'Expedition',          durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Expedition details', bookingLabel: 'Available departures' },
  ADVENTURE:         { gradient: 'from-orange-500 to-red-700',    emoji: '🧗', label: 'Adventure',           durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Activity highlights',bookingLabel: 'Available dates'      },
  TOUR_PACKAGE:      { gradient: 'from-blue-600 to-blue-900',     emoji: '🗺️', label: 'Tour Package',        durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'What\'s included',   bookingLabel: 'Available departures' },
  SPIRITUAL_CULTURAL:{ gradient: 'from-amber-600 to-orange-700',  emoji: '🛕', label: 'Spiritual & Cultural',durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Tour highlights',    bookingLabel: 'Available dates'      },
  TOUR_TRAVEL:       { gradient: 'from-teal-500 to-cyan-700',     emoji: '🚌', label: 'Tours & Travel',      durationLabel: 'days',       groupLabel: 'Max group size', priceUnit: 'per person',  highlightsLabel: 'Tour highlights',    bookingLabel: 'Available dates'      },
  FLIGHT:            { gradient: 'from-sky-500 to-blue-700',      emoji: '✈️', label: 'Flight',             durationLabel: 'h flight',   groupLabel: 'Total seats',    priceUnit: 'per seat',    highlightsLabel: 'Flight details',     bookingLabel: 'Available flights'    },
  HOTEL:             { gradient: 'from-rose-500 to-pink-700',     emoji: '🏨', label: 'Hotel',              durationLabel: 'night min',  groupLabel: 'Max guests',     priceUnit: 'per night',   highlightsLabel: 'Amenities & features',bookingLabel: 'Availability'        },
  BUS:               { gradient: 'from-indigo-500 to-violet-700', emoji: '🚍', label: 'Bus Route',          durationLabel: 'h journey',  groupLabel: 'Total seats',    priceUnit: 'per seat',    highlightsLabel: 'Route & bus details',bookingLabel: 'Available departures' },
};
const FALLBACK = { gradient: 'from-gray-600 to-gray-800', emoji: '🌏', label: 'Experience', durationLabel: 'days', groupLabel: 'Max group', priceUnit: '', highlightsLabel: 'Highlights', bookingLabel: 'Availability' };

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
              <span className="inline-block text-xs font-semibold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-3">
                {style.emoji} {style.label}
              </span>
              <h1 className="text-xl sm:text-3xl md:text-5xl font-extrabold leading-tight mb-3">
                {product.title}
              </h1>
              <p className="text-white/80 flex items-center gap-1.5 text-sm">
                <span>📍</span> {product.location}
              </p>
            </div>

            {/* Key stats strip */}
            <div className="flex flex-wrap gap-4 md:text-right">
              <div className="bg-white/10 rounded-xl px-4 py-3">
                <p className="text-xs text-white/60 mb-0.5">{product.category === 'HOTEL' ? 'Min stay' : product.category === 'BUS' ? 'Journey' : 'Duration'}</p>
                <p className="font-bold">{product.durationDays} {style.durationLabel}</p>
              </div>
              <div className="bg-white/10 rounded-xl px-4 py-3">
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
              <h2 className="text-xl font-bold text-gray-900 mb-3">
                {product.category === 'HOTEL' ? 'About this property' : product.category === 'BUS' ? 'About this route' : 'About this experience'}
              </h2>
              <p className="text-gray-600 leading-relaxed whitespace-pre-line">{product.description}</p>
            </section>

            {/* Highlights */}
            {product.highlights.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-900 mb-3">{style.highlightsLabel}</h2>
                <ul className="space-y-2">
                  {product.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                      <span className="text-green-500 mt-0.5 shrink-0">✓</span>
                      {h}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* ── Complete your trip ── shown for core tour categories */}
            {product.crossSells && product.crossSells.length > 0 && (
              <section className="bg-amber-50 rounded-2xl p-5 border border-amber-100">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">🛒</span>
                  <h2 className="text-base font-extrabold text-gray-900">Complete your trip</h2>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                  These are often added together with this package. Select them when you book.
                </p>
                <div className="space-y-3">
                  {product.crossSells.map((cs) => {
                    const CAT_EMOJI: Record<string, string> = {
                      HOTEL: '🏨', BUS: '🚍', ADVENTURE: '🧗', TREKKING: '🥾',
                      FLIGHT: '✈️', TOUR_PACKAGE: '🗺️', SPIRITUAL_CULTURAL: '🛕',
                    };
                    const emoji = CAT_EMOJI[cs.category] ?? '🌏';
                    const departure = cs.departures[0];
                    const price = departure?.priceAmount ?? cs.priceAmount;
                    const cur = departure?.priceAmount != null ? departure.priceCurrency : cs.priceCurrency;
                    const foreign = departure?.foreignPriceAmount ?? cs.foreignPriceAmount;
                    return (
                      <Link
                        key={cs.id}
                        href={`/catalog/${cs.slug}`}
                        className="flex items-center gap-3 p-3 bg-white rounded-xl border border-amber-100 hover:border-amber-300 hover:shadow-sm transition-all group"
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-amber-100 flex items-center justify-center">
                          {cs.images[0]
                            ? <img src={cs.images[0]} alt={cs.title} className="w-full h-full object-cover" />
                            : <span className="text-xl">{emoji}</span>
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{emoji} {cs.category.replace(/_/g, ' ')}</p>
                          <p className="text-sm font-semibold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-1">{cs.title}</p>
                          <p className="text-xs text-gray-500">📍 {cs.location}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-gray-900">
                            <LocalizedPrice localAmount={price} localCurrency={cur} foreignAmount={foreign} />
                          </p>
                          <p className="text-[10px] text-amber-700 font-semibold mt-0.5">+ Add when booking →</p>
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
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sticky top-20">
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
        <div className="border-t border-gray-100 bg-gray-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-end justify-between mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Recommended for you</p>
                <h2 className="text-xl font-extrabold text-gray-900">People also love</h2>
                <p className="text-sm text-gray-500 mt-0.5">Other Nepal experiences worth exploring</p>
              </div>
              <Link href={`/catalog?category=${product.category}`} className="hidden sm:block text-sm font-semibold text-red-600 hover:underline whitespace-nowrap">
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
                const CAT_EMOJI: Record<string, string> = {
                  TREKKING: '🥾', EXPEDITION: '⛰️', ADVENTURE: '🧗', HOTEL: '🏨',
                  BUS: '🚍', FLIGHT: '✈️', TOUR_PACKAGE: '🗺️',
                  SPIRITUAL_CULTURAL: '🛕', TOUR_TRAVEL: '🚌',
                };
                const emoji = CAT_EMOJI[s.category] ?? '🌏';
                const GRADIENT: Record<string, string> = {
                  TREKKING: 'from-green-700 to-green-900', EXPEDITION: 'from-purple-700 to-purple-900',
                  ADVENTURE: 'from-orange-500 to-red-700', HOTEL: 'from-rose-500 to-pink-700',
                  BUS: 'from-indigo-500 to-violet-700', FLIGHT: 'from-sky-500 to-blue-700',
                  TOUR_PACKAGE: 'from-blue-600 to-blue-900', SPIRITUAL_CULTURAL: 'from-amber-600 to-orange-700',
                  TOUR_TRAVEL: 'from-teal-500 to-cyan-700',
                };
                const grad = GRADIENT[s.category] ?? 'from-gray-600 to-gray-800';

                return (
                  <Link
                    key={s.id}
                    href={`/catalog/${s.slug}`}
                    className="group flex-none w-64 sm:w-auto bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all snap-start"
                  >
                    {/* Image */}
                    <div className={`relative h-36 bg-gradient-to-br ${grad} flex items-center justify-center`}>
                      {s.images[0]
                        ? <img src={s.images[0]} alt={s.title} className="w-full h-full object-cover" />
                        : <span className="text-5xl opacity-80">{emoji}</span>
                      }
                      <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-black/50 to-transparent" />
                      <span className="absolute bottom-2 left-3 text-white text-xs font-bold">
                        🗓 {s.durationDays}d
                      </span>
                    </div>
                    {/* Content */}
                    <div className="p-3">
                      <p className="font-semibold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-2 text-sm leading-snug mb-1">
                        {s.title}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
                        <span>📍</span>{s.location}
                      </p>
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase font-semibold">From</p>
                          <p className="text-sm font-extrabold text-gray-900">
                            <LocalizedPrice localAmount={price} localCurrency={cur} foreignAmount={foreign} />
                          </p>
                        </div>
                        <span className="text-xs text-red-600 font-semibold group-hover:underline">View →</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <Link href={`/catalog?category=${product.category}`} className="sm:hidden mt-5 block text-center text-sm font-semibold text-red-600 hover:underline">
              See all similar →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
