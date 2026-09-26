import { cache } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ApiError, catalogApi, type ProductDetail } from '@/lib/api';
import { categoryInfo } from '@/lib/categories';
import { availableSlots, formatDuration, formatPrice, formatShortDate, fromPrice } from '@/lib/format';
import { productGallery, productImage } from '@/lib/imagery';
import { bundleReasonLabel } from '@/lib/bundles';
import { absoluteUrl, site } from '@/lib/site';
import { metaDescription, pageMetadata } from '@/lib/seo';
import JsonLd from '@/components/json-ld';
import Breadcrumbs from '@/components/ui/breadcrumbs';
import SmartImage from '@/components/ui/smart-image';
import Price from '@/components/ui/price';
import RatingSummary from '@/components/ui/rating';
import ProductCard from '@/components/product-card';
import BookingWidget from '@/components/booking-widget';
import ReviewSection from '@/components/review-section';
import WishlistButton from '@/components/wishlist-button';
import Gallery from '@/components/product/gallery';
import BundleBuilder, { type BundleEntry } from '@/components/product/bundle-builder';
import Itinerary from '@/components/product/itinerary';
import Departures from '@/components/product/departures';
import MobileBookBar from '@/components/product/mobile-book-bar';

// Each product page is generated on first visit, cached, and refreshed every
// 5 minutes or as soon as the API reports a change (tag "catalog").
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

/** 404 only when the product really doesn't exist; other failures surface as errors. */
const getProduct = cache(async (slug: string): Promise<ProductDetail | null> => {
  try {
    return await catalogApi.getBySlug(slug);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

function imageUrl(src: string | { src: string }): string {
  const path = typeof src === 'string' ? src : src.src;
  return path.startsWith('http') ? path : absoluteUrl(path);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: 'Trip not found', robots: { index: false } };

  const info = categoryInfo(product.category);
  const image = productImage(product);
  const price = fromPrice(product);
  const lead = `${formatDuration(product.durationDays, info.durationUnit)} ${info.label.toLowerCase()} in ${product.location}, from ${formatPrice(price.local, price.localCurrency)}.`;

  return pageMetadata({
    title: product.title,
    description: metaDescription(`${lead} ${product.description}`),
    path: `/catalog/${slug}`,
    image: typeof image.src === 'string'
      ? { url: imageUrl(image.src) }
      : { url: imageUrl(image.src), width: image.src.width, height: image.src.height },
    imageAlt: product.title,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [itinerary, reviews] = await Promise.all([
    catalogApi.itinerary(product.id).catch(() => []),
    catalogApi.reviews(product.id, 1, 6).catch(() => null),
  ]);

  const info = categoryInfo(product.category);
  const gallery = productGallery(product);
  const hero = productImage(product);
  const price = fromPrice(product);
  const departures = product.departures ?? [];
  const next = departures[0];
  const bookable = departures.some((d) => availableSlots(d.totalSlots, d.bookedSlots) > 0);
  const crossSells = product.crossSells ?? [];
  const similar = product.similar ?? [];
  const ownPhotos = product.images?.filter(Boolean).length ?? 0;

  const toEntry = (p: ProductDetail | NonNullable<ProductDetail['crossSells']>[number], reason: string): BundleEntry => {
    const img = productImage(p);
    const pr = fromPrice(p);
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      categoryLabel: categoryInfo(p.category).label,
      image: { src: img.src, alt: img.alt, fallback: img.fallback },
      local: pr.local,
      localCurrency: pr.localCurrency,
      foreign: pr.foreign,
      unit: categoryInfo(p.category).unit,
      reason,
      nextDate: p.departures[0]?.startDate ?? null,
    };
  };
  const bundleHeading = crossSells.some((c) => c.bundleReason === 'bought_together')
    ? 'Frequently booked together'
    : 'Complete your trip — book together';

  const facts = [
    { label: product.category === 'HOTEL' ? 'Minimum stay' : 'Duration', value: formatDuration(product.durationDays, info.durationUnit) },
    { label: product.category === 'HOTEL' ? 'Guests' : 'Group size', value: `Up to ${product.maxGroupSize}` },
    { label: 'Next departure', value: next ? formatShortDate(next.startDate) : 'On request' },
    { label: 'Operator', value: product.supplier.name },
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: metaDescription(product.description, 300),
    image: gallery.map((g) => imageUrl(g.src as string | { src: string })),
    sku: product.slug,
    category: info.plural,
    brand: { '@type': 'Brand', name: product.supplier.name },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/catalog/${product.slug}`),
      priceCurrency: price.localCurrency,
      price: (price.local / 100).toFixed(2),
      availability: bookable ? 'https://schema.org/InStock' : departures.length ? 'https://schema.org/SoldOut' : 'https://schema.org/PreOrder',
      seller: { '@type': 'Organization', name: site.name, url: site.url },
    },
    ...(product.rating && product.rating.count > 0 && product.rating.average !== null
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating.average, reviewCount: product.rating.count, bestRating: 5, worstRating: 1 } }
      : {}),
  };

  return (
    <article className="pb-24 lg:pb-0">
      <JsonLd data={jsonLd} />

      {/* ── Hero ── */}
      <section className="relative isolate flex min-h-[560px] flex-col justify-end overflow-hidden bg-navy-950 text-white lg:min-h-[78svh]">
        <SmartImage src={hero.src} fallback={hero.fallback} alt={hero.alt} fill priority sizes="100vw" quality={80} className="-z-10 animate-ken-burns object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950 via-navy-950/40 to-navy-950/60" aria-hidden="true" />

        <div className="container-x pb-10 pt-[calc(var(--header-h)+2rem)] lg:pb-14">
          <Breadcrumbs items={[{ name: 'Experiences', href: '/catalog' }, { name: info.plural, href: `/catalog?category=${product.category}` }, { name: product.title, href: `/catalog/${product.slug}` }]} />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="bg-brand-500 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em]">{info.label}</span>
            <RatingSummary rating={product.rating} className="text-white" />
          </div>
          <h1 className="hero-text-shadow mt-4 max-w-4xl animate-fade-up text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
            {product.title}
          </h1>
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-white/80">
            <svg className="h-4 w-4 text-brand-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            {product.location}
          </p>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden border border-white/15 bg-white/15 backdrop-blur-md sm:grid-cols-4 lg:max-w-4xl">
            {facts.map((f) => (
              <div key={f.label} className="bg-navy-950/55 px-4 py-4 sm:px-5">
                <dt className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/50">{f.label}</dt>
                <dd className="mt-1 truncate text-sm font-bold sm:text-base">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ── Section nav ── */}
      <nav aria-label="On this page" className="sticky top-16 z-30 border-b border-sand-200 bg-white/95 backdrop-blur lg:top-[4.5rem]">
        <div className="container-x flex items-center justify-between gap-6">
          <ul className="no-scrollbar flex gap-6 overflow-x-auto text-[11px] font-extrabold uppercase tracking-[0.14em] text-navy-800/60">
            {[
              ['#overview', 'Overview'],
              ...(crossSells.length ? [['#bundle', 'Book together']] : []),
              ...(itinerary.length ? [['#itinerary', 'Itinerary']] : []),
              ...(departures.length ? [['#dates', 'Dates']] : []),
              ['#reviews', 'Reviews'],
            ].map(([href, label]) => (
              <li key={href}>
                <a href={href} className="block whitespace-nowrap border-b-2 border-transparent py-4 transition-colors hover:border-brand-500 hover:text-navy-800">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="hidden shrink-0 items-center gap-4 md:flex">
            <p className="text-right text-sm font-extrabold text-navy-800">
              <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-navy-800/45">From</span>
              <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
            </p>
            <a href="#book" className="btn btn-primary !px-5 !py-2.5">Book</a>
          </div>
        </div>
      </nav>

      {/* ── Body ── */}
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16 lg:py-16">
        <div className="min-w-0 space-y-16">
          <section id="overview" aria-labelledby="overview-heading" className="scroll-mt-32">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Overview</p>
                <h2 id="overview-heading" className="mt-3 text-2xl font-extrabold text-navy-800 sm:text-3xl">
                  {product.category === 'HOTEL' ? 'About this stay' : product.category === 'FLIGHT' || product.category === 'BUS' ? 'About this route' : 'About this experience'}
                </h2>
              </div>
              <WishlistButton packageId={product.id} variant="outline" className="!h-11 !w-11 shrink-0" />
            </div>
            <div className="mt-6 space-y-4 text-base leading-relaxed text-navy-800/75">
              {product.description.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="whitespace-pre-line">{para}</p>
              ))}
            </div>

            {product.highlights.length > 0 && (
              <div className="mt-10">
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-navy-800">{info.highlightsLabel}</h3>
                <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {product.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-navy-800/80">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-brand-50 text-brand-600" aria-hidden="true">
                        <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2}><path d="M2.5 6.5l2.5 2.5 4.5-6" /></svg>
                      </span>
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.permitFeePerDayAmount ? (
              <p className="mt-8 border-l-2 border-brand-500 bg-sand-100 px-5 py-4 text-sm text-navy-800/75">
                Government permit fees for Nepali nationals are added at checkout:{' '}
                <strong className="text-navy-800">{formatPrice(product.permitFeePerDayAmount, 'NPR')} per person per day</strong>. Visitor prices already include permits.
              </p>
            ) : null}
          </section>

          {ownPhotos >= 2 && <Gallery images={gallery} fallback={hero.fallback} />}

          {crossSells.length > 0 && (
            <BundleBuilder
              heading={bundleHeading}
              base={toEntry(product, 'This trip')}
              items={crossSells.map((c) => toEntry(c, bundleReasonLabel(c.bundleReason, c.bundleArea)))}
            />
          )}

          <Itinerary days={itinerary} />

          <Departures
            slug={product.slug}
            departures={departures}
            base={{ priceAmount: product.priceAmount, priceCurrency: product.priceCurrency, foreignPriceAmount: product.foreignPriceAmount }}
            unit={info.unit}
          />

          <section aria-label="Operator" className="flex flex-col gap-5 border border-sand-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-navy-800 text-brand-400" aria-hidden="true">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}>
                  <path d="M12 3l7 3v5c0 4.5-3 8.3-7 9.5-4-1.2-7-5-7-9.5V6l7-3zm-3 9l2 2 4-4" />
                </svg>
              </span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">Operated by</p>
                <p className="text-lg font-extrabold text-navy-800">{product.supplier.name}</p>
                <p className="text-xs text-navy-800/55">Licensed local operator, verified by {site.name}</p>
              </div>
            </div>
            <Link href={`/contact?subject=${encodeURIComponent(`Question about ${product.title}`)}`} className="btn btn-outline !px-5 !py-3">
              Ask a question
            </Link>
          </section>

          <ReviewSection packageId={product.id} initial={reviews} />
        </div>

        <aside id="book" aria-label="Book this trip" className="scroll-mt-32 lg:sticky lg:top-32 lg:self-start">
          <BookingWidget
            slug={product.slug}
            title={product.title}
            category={product.category}
            priceAmount={price.local}
            priceCurrency={price.localCurrency}
            foreignPriceAmount={price.foreign}
            unit={info.unit}
            departures={departures}
            maxGroupSize={product.maxGroupSize}
          />
          <div className="mt-4 flex items-center gap-4 bg-navy-800 p-5 text-white">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">Need help choosing?</p>
              <p className="text-xs text-white/60">{site.contact.hours}</p>
            </div>
            <a href={site.contact.phoneHref} className="shrink-0 text-sm font-extrabold text-brand-400 hover:text-white">
              {site.contact.phone}
            </a>
          </div>
        </aside>
      </div>

      {/* ── Similar ── */}
      {similar.length > 0 && (
        <section className="border-t border-sand-200 bg-white py-16 lg:py-20">
          <div className="container-x">
            <div className="flex items-end justify-between gap-6">
              <div>
                <p className="eyebrow">You may also like</p>
                <h2 className="mt-3 text-3xl font-extrabold text-navy-800">
                  More <span className="serif-accent text-brand-500">{info.plural.toLowerCase()}</span> to explore
                </h2>
              </div>
              <Link href={`/catalog?category=${product.category}`} className="hidden text-xs font-extrabold uppercase tracking-[0.16em] text-navy-800 hover:text-brand-600 sm:block">
                See all →
              </Link>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similar.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
              ))}
            </div>
          </div>
        </section>
      )}

      <MobileBookBar local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} unit={info.unit} />
    </article>
  );
}
