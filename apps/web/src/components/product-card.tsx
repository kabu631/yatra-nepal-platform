import Link from 'next/link';
import type { ProductCard as ProductCardType } from '@/lib/api';
import { categoryInfo } from '@/lib/categories';
import { availableSlots, formatDuration, formatShortDate, fromPrice } from '@/lib/format';
import { productImage } from '@/lib/imagery';
import SmartImage from './ui/smart-image';
import Price from './ui/price';
import RatingSummary from './ui/rating';
import WishlistButton from './wishlist-button';

interface Props {
  product: ProductCardType;
  priority?: boolean;
  /** next/image sizes hint for the grid this card sits in. */
  sizes?: string;
  /** "list" is the wide results-page row: photo, details and price side by side. */
  layout?: 'grid' | 'list';
}

const PIN = 'M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z';

/** Photo-led product card. The title link stretches over the whole card. */
export default function ProductCard({
  product,
  priority = false,
  sizes = '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw',
  layout = 'grid',
}: Props) {
  const image = productImage(product);
  const info = categoryInfo(product.category);
  const price = fromPrice(product);
  const next = product.departures[0];
  const left = next ? availableSlots(next.totalSlots, next.bookedSlots) : null;

  if (layout === 'list') {
    const highlights = product.highlights.slice(0, 3);
    const facts = [
      formatDuration(product.durationDays, info.durationUnit),
      `Up to ${product.maxGroupSize} ${product.category === 'HOTEL' ? 'guests' : 'people'}`,
      next ? `Next departure ${formatShortDate(next.startDate)}` : 'Dates on request',
    ];
    return (
      <article className="zoom-parent group relative grid bg-white shadow-card transition-shadow duration-500 hover:shadow-lift sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_12.5rem] xl:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_13.5rem]">
        {/* Photo */}
        <div className="relative aspect-[16/10] overflow-hidden bg-navy-800 sm:aspect-auto sm:min-h-[15.5rem]">
          <SmartImage src={image.src} fallback={image.fallback} alt={image.alt} fill sizes={sizes} priority={priority} className="zoom-img object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-transparent" aria-hidden="true" />
          <span className="absolute left-4 top-4 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800">
            {info.label}
          </span>
          <WishlistButton packageId={product.id} className="absolute right-3 top-3" />
          {left !== null && left > 0 && left <= 5 && (
            <span className="absolute bottom-4 left-4 bg-brand-500 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white">
              {left === 1 ? 'Last spot' : `${left} spots left`}
            </span>
          )}
          {left === 0 && (
            <span className="absolute bottom-4 left-4 bg-navy-950/80 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white">
              Next date full
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex min-w-0 flex-col p-5 sm:p-6">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">
            <svg className="h-3 w-3 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d={PIN} clipRule="evenodd" />
            </svg>
            <span className="truncate">{product.location}</span>
          </p>
          <h3 className="mt-2 text-xl font-extrabold leading-snug text-navy-800">
            <Link
              href={`/catalog/${product.slug}`}
              className="line-clamp-2 transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-brand-600"
            >
              {product.title}
            </Link>
          </h3>
          <RatingSummary rating={product.rating} className="mt-2 text-navy-800" />

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-navy-800/60">
            {facts.map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <span className="h-1 w-1 bg-brand-500" aria-hidden="true" />
                {fact}
              </li>
            ))}
          </ul>

          {highlights.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-sm text-navy-800/75">
              {highlights.map((h) => (
                <li key={h} className="flex items-start gap-2">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                    <path d="M4 10.5l3.5 3.5L16 6" />
                  </svg>
                  <span className="line-clamp-1">{h}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-auto pt-4 text-[11px] font-semibold text-navy-800/45">Operated by {product.supplier.name}</p>
        </div>

        {/* Price */}
        <div className="flex items-center justify-between gap-4 border-t border-sand-100 px-5 py-4 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-l lg:border-t-0 lg:px-6 lg:py-6 lg:text-right">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-800/45">From</p>
            <p className="text-2xl font-extrabold tracking-tight text-navy-800">
              <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
            </p>
            <p className="text-[11px] text-navy-800/45">{info.unit}</p>
          </div>
          <span
            className="btn btn-dark btn-sm shrink-0 transition-colors duration-500 group-hover:bg-brand-500 lg:mt-5"
            aria-hidden="true"
          >
            View trip
            <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M4 10h12m-5-5l5 5-5 5" />
            </svg>
          </span>
        </div>
      </article>
    );
  }

  return (
    <article className="zoom-parent group relative flex h-full flex-col bg-white shadow-card transition-shadow duration-500 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-navy-800">
        <SmartImage
          src={image.src}
          fallback={image.fallback}
          alt={image.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="zoom-img object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-transparent to-navy-950/10" aria-hidden="true" />

        <span className="absolute left-4 top-4 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800">
          {info.label}
        </span>
        <WishlistButton packageId={product.id} className="absolute right-3 top-3" />

        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
          <span className="text-xs font-bold tracking-wide">{formatDuration(product.durationDays, info.durationUnit)}</span>
          {left !== null && left > 0 && left <= 5 && (
            <span className="bg-brand-500 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em]">
              {left === 1 ? 'Last spot' : `${left} spots left`}
            </span>
          )}
          {left === 0 && (
            <span className="bg-navy-950/80 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em]">Next date full</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">
          <svg className="h-3 w-3 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d={PIN} clipRule="evenodd" />
          </svg>
          <span className="truncate">{product.location}</span>
        </p>

        <h3 className="mt-2 text-lg font-extrabold leading-snug text-navy-800">
          <Link
            href={`/catalog/${product.slug}`}
            className="line-clamp-2 transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-brand-600"
          >
            {product.title}
          </Link>
        </h3>

        <RatingSummary rating={product.rating} className="mt-2 text-navy-800" />

        <p className="mt-2 text-xs text-navy-800/55">
          {next ? <>Next departure {formatShortDate(next.startDate)}</> : 'Dates on request'}
          {' · '}
          Up to {product.maxGroupSize} {product.category === 'HOTEL' ? 'guests' : 'people'}
        </p>

        <div className="mt-auto flex items-end justify-between border-t border-sand-100 pt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-navy-800/45">From</p>
            <p className="text-xl font-extrabold tracking-tight text-navy-800">
              <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
            </p>
            <p className="text-[11px] text-navy-800/45">{info.unit}</p>
          </div>
          <span
            className="flex h-10 w-10 items-center justify-center border border-sand-200 text-navy-800 transition-all duration-500 group-hover:border-brand-500 group-hover:bg-brand-500 group-hover:text-white"
            aria-hidden="true"
          >
            <svg className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-0.5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M4 10h12m-5-5l5 5-5 5" />
            </svg>
          </span>
        </div>
      </div>
    </article>
  );
}
