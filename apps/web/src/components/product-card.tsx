'use client';

import Link from 'next/link';
import type { ProductCard as ProductCardType } from '@/lib/api';
import { formatPrice, formatDate, availableSlots } from '@/lib/format';
import { useNationality } from '@/context/nationality';
import WishlistButton from '@/components/wishlist-button';

const CATEGORY_STYLES: Record<string, { gradient: string; emoji: string }> = {
  TREKKING:          { gradient: 'from-green-700 to-green-900',   emoji: '🥾' },
  EXPEDITION:        { gradient: 'from-purple-700 to-purple-900', emoji: '⛰️' },
  ADVENTURE:         { gradient: 'from-orange-500 to-red-700',    emoji: '🧗' },
  TOUR_PACKAGE:      { gradient: 'from-blue-600 to-blue-900',     emoji: '🗺️' },
  SPIRITUAL_CULTURAL:{ gradient: 'from-amber-600 to-orange-700',  emoji: '🛕' },
  TOUR_TRAVEL:       { gradient: 'from-teal-500 to-cyan-700',     emoji: '🚌' },
  FLIGHT:            { gradient: 'from-sky-500 to-blue-700',      emoji: '✈️' },
  HOTEL:             { gradient: 'from-rose-500 to-pink-700',     emoji: '🏨' },
  BUS:               { gradient: 'from-indigo-500 to-violet-700', emoji: '🚍' },
};

const FALLBACK_STYLE = { gradient: 'from-gray-600 to-gray-800', emoji: '🌏' };

function StarIcon() {
  return (
    <svg
      className="w-4 h-4 text-amber-400"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
      />
    </svg>
  );
}

interface Props {
  product: ProductCardType;
}

export default function ProductCard({ product }: Props) {
  const style   = CATEGORY_STYLES[product.category] ?? FALLBACK_STYLE;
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

  // Show strikethrough original price when departure overrides the base price at a lower rate
  const showOriginal   = depPrice !== null && depPrice < product.priceAmount;
  const originalFormatted = showOriginal
    ? formatPrice(product.priceAmount, product.priceCurrency)
    : null;

  return (
    <Link
      href={`/catalog/${product.slug}`}
      className="group flex bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-red-100 transition-all overflow-hidden min-h-[140px]"
    >
      {/* ── Image ── */}
      <div className={`relative w-44 sm:w-56 shrink-0 bg-gradient-to-br ${style.gradient}`}>
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.images[0]}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-5xl opacity-80">{style.emoji}</span>
          </div>
        )}

        {slots !== null && slots > 0 && slots <= 3 && (
          <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-500 text-white">
            {slots === 1 ? 'Last spot!' : `${slots} left`}
          </span>
        )}
        {slots === 0 && (
          <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-800 text-white">
            Sold out
          </span>
        )}

        <WishlistButton packageId={product.id} className="absolute top-2 right-2" />
      </div>

      {/* ── Content ── */}
      <div className="flex-1 px-4 py-4 min-w-0">
        <h3 className="font-bold text-gray-900 text-base sm:text-lg leading-snug group-hover:text-red-600 transition-colors">
          {product.title}
          <span className="font-normal text-gray-400 text-sm"> — {product.supplier.name}</span>
        </h3>

        <div className="flex items-center gap-1 mt-1.5 text-red-500 text-sm">
          <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
              clipRule="evenodd"
            />
          </svg>
          <span>{product.location}</span>
        </div>

        <div className="flex items-center gap-0.5 mt-2">
          {[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} />)}
        </div>

        <div className="flex flex-wrap gap-3 mt-2.5 text-xs text-gray-500">
          <span>🗓 {product.durationDays} day{product.durationDays !== 1 ? 's' : ''}</span>
          <span>👥 Max {product.maxGroupSize}</span>
          {nextDep && (
            <span>Next dep: {formatDate(nextDep.startDate)}</span>
          )}
        </div>
      </div>

      {/* ── Price + CTA ── */}
      <div className="border-l border-gray-100 px-4 py-4 flex flex-col items-end justify-between shrink-0 w-36 sm:w-44">
        <div className="text-right">
          <p className="text-xs text-gray-400 mb-0.5">Starting from</p>
          {originalFormatted && (
            <p className="text-sm line-through text-red-500">{originalFormatted}</p>
          )}
          <p className="text-lg sm:text-xl font-bold text-gray-900">
            {formatPrice(displayPrice, displayCurrency)}
          </p>
        </div>

        <span className="mt-3 bg-red-600 group-hover:bg-red-700 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-lg transition-colors whitespace-nowrap">
          Book now
        </span>
      </div>
    </Link>
  );
}
