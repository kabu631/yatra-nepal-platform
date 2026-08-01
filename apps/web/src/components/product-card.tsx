'use client';

import Link from 'next/link';
import type { ProductCard as ProductCardType } from '@/lib/api';
import { formatPrice, formatDate, availableSlots } from '@/lib/format';
import { useNationality } from '@/context/nationality';
import WishlistButton from '@/components/wishlist-button';

const CATEGORY_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  TREKKING:          { label: 'Trekking', bg: 'bg-[#FF5B00]', text: 'text-white' },
  EXPEDITION:        { label: 'Expedition', bg: 'bg-[#FF5B00]', text: 'text-white' },
  ADVENTURE:         { label: 'Adventure', bg: 'bg-[#FF5B00]', text: 'text-white' },
  TOUR_PACKAGE:      { label: 'Tour Package', bg: 'bg-[#FF5B00]', text: 'text-white' },
  SPIRITUAL_CULTURAL:{ label: 'Cultural', bg: 'bg-[#FF5B00]', text: 'text-white' },
  TOUR_TRAVEL:       { label: 'Day Tour', bg: 'bg-[#FF5B00]', text: 'text-white' },
  FLIGHT:            { label: 'Flight', bg: 'bg-[#FF5B00]', text: 'text-white' },
  HOTEL:             { label: 'Hotel', bg: 'bg-[#FF5B00]', text: 'text-white' },
  BUS:               { label: 'Bus', bg: 'bg-[#FF5B00]', text: 'text-white' },
};

function StarIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-amber-500 fill-amber-500" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

interface Props {
  product: ProductCardType;
}

export default function ProductCard({ product }: Props) {
  const catStyle = CATEGORY_LABELS[product.category] ?? { label: product.category, bg: 'bg-[#FF5B00]', text: 'text-white' };
  const { visitorType } = useNationality();
  const nextDep = product.departures[0];
  const slots   = nextDep ? availableSlots(nextDep.totalSlots, nextDep.bookedSlots) : null;

  const isInternational = visitorType === 'international';
  const depPrice        = nextDep?.priceAmount ?? null;
  const nepaliPrice     = depPrice !== null ? depPrice : product.priceAmount;
  const foreignPriceRaw = nextDep?.foreignPriceAmount ?? product.foreignPriceAmount ?? null;

  let displayPrice: number;
  let displayCurrency: string;

  if (isInternational && foreignPriceRaw !== null) {
    displayPrice    = foreignPriceRaw;
    displayCurrency = 'USD';
  } else {
    displayPrice    = nepaliPrice;
    displayCurrency = product.priceCurrency;
  }

  const showOriginal = depPrice !== null && depPrice < product.priceAmount;
  const originalFormatted = showOriginal
    ? formatPrice(product.priceAmount, product.priceCurrency)
    : null;

  return (
    <Link
      href={`/catalog/${product.slug}`}
      className="group flex flex-col sm:flex-row bg-white rounded-none border border-slate-200 theme-card-shadow theme-card-hover overflow-hidden transition-all duration-300"
    >
      {/* ── Image Wrapper ── */}
      <div className="relative w-full sm:w-64 h-56 sm:h-auto shrink-0 bg-[#19284D] overflow-hidden">
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.images[0]}
            alt={product.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#19284D] to-[#0A1C36] text-[#FF5B00]">
            <svg className="w-12 h-12 text-[#FF5B00]/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* Overlay Dark Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#19284D]/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

        {/* Floating Top Left Category Badge */}
        <span className={`absolute top-3 left-3 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-none shadow-md ${catStyle.bg} ${catStyle.text}`}>
          {catStyle.label}
        </span>

        {/* Slots Left Badge */}
        {slots !== null && slots > 0 && slots <= 3 && (
          <span className="absolute bottom-3 left-3 text-[10px] font-extrabold px-3 py-1 rounded-none bg-[#FF5B00] text-white shadow-sm uppercase tracking-wider">
            {slots === 1 ? '1 Spot Left' : `${slots} Spots Left`}
          </span>
        )}
        {slots === 0 && (
          <span className="absolute bottom-3 left-3 text-[10px] font-extrabold px-3 py-1 rounded-none bg-[#19284D] text-slate-200 shadow-sm uppercase tracking-wider">
            Sold out
          </span>
        )}

        {/* Wishlist Button Top Right */}
        <WishlistButton packageId={product.id} className="absolute top-3 right-3 shadow-md backdrop-blur-md bg-white/90 rounded-none p-1.5" />
      </div>

      {/* ── Main Details Column ── */}
      <div className="flex-1 p-6 flex flex-col justify-between min-w-0">
        <div>
          {/* Location & Operator */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-2 gap-2">
            <div className="flex items-center gap-1 text-[#FF5B00] font-bold truncate uppercase tracking-wider">
              <svg className="w-3.5 h-3.5 shrink-0 text-[#FF5B00]" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
              <span className="truncate">{product.location}</span>
            </div>
            <span className="text-[11px] text-slate-400 shrink-0 font-medium">{product.supplier.name}</span>
          </div>

          {/* Title */}
          <h3 className="font-heading font-bold text-[#19284D] text-lg sm:text-xl leading-snug group-hover:text-[#FF5B00] transition-colors line-clamp-2">
            {product.title}
          </h3>

          {/* Ratings & Reviews */}
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} />)}
            </div>
            <span className="text-xs font-extrabold text-[#19284D]">4.9</span>
            <span className="text-[11px] text-slate-500 font-medium">(120+ reviews)</span>
          </div>
        </div>

        {/* Feature Pills Footer */}
        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs font-bold text-[#19284D] pt-3 border-t border-slate-100">
          <span className="bg-slate-100 px-3 py-1 rounded-none text-[#19284D] uppercase tracking-wider">
            {product.durationDays} Day{product.durationDays !== 1 ? 's' : ''}
          </span>
          <span className="bg-slate-100 px-3 py-1 rounded-none text-[#19284D] uppercase tracking-wider">
            Max {product.maxGroupSize} People
          </span>
          {nextDep && (
            <span className="bg-[#FFF4EE] text-[#FF5B00] px-3 py-1 rounded-none font-extrabold border border-[#FF5B00]/20 uppercase tracking-wider">
              Dep: {formatDate(nextDep.startDate)}
            </span>
          )}
        </div>
      </div>

      {/* ── Price + CTA Right Column ── */}
      <div className="sm:border-l border-t sm:border-t-0 border-slate-100 p-6 flex sm:flex-col items-center sm:items-end justify-between shrink-0 bg-slate-50/50 w-full sm:w-52">
        <div className="text-left sm:text-right">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">Starting from</p>
          {originalFormatted && (
            <p className="text-xs line-through text-[#FF5B00] font-medium">{originalFormatted}</p>
          )}
          <p className="text-xl sm:text-2xl font-extrabold text-[#19284D] tracking-tight">
            {formatPrice(displayPrice, displayCurrency)}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">per person</p>
        </div>

        <span className="mt-0 sm:mt-4 bg-[#FF5B00] group-hover:bg-[#e05000] text-white text-xs font-extrabold px-5 py-2.5 rounded-none shadow-md shadow-[#FF5B00]/20 transition-all whitespace-nowrap uppercase tracking-wider">
          Explore Tour →
        </span>
      </div>
    </Link>
  );
}
