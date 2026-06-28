'use client';

import Link from 'next/link';
import type { ProductCard as ProductCardType } from '@/lib/api';
import { formatPrice, formatDate, availableSlots } from '@/lib/format';
import { useNationality } from '@/context/nationality';
import WishlistButton from '@/components/wishlist-button';

const CATEGORY_STYLES: Record<string, { gradient: string; badge: string; emoji: string; durationLabel: string; groupLabel: string; priceLabel: string }> = {
  TREKKING:          { gradient: 'from-green-700 to-green-900',   badge: 'bg-green-100 text-green-800',   emoji: '🥾', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  EXPEDITION:        { gradient: 'from-purple-700 to-purple-900', badge: 'bg-purple-100 text-purple-800', emoji: '⛰️', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  ADVENTURE:         { gradient: 'from-orange-500 to-red-700',    badge: 'bg-orange-100 text-orange-800', emoji: '🧗', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  TOUR_PACKAGE:      { gradient: 'from-blue-600 to-blue-900',     badge: 'bg-blue-100 text-blue-800',     emoji: '🗺️', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  SPIRITUAL_CULTURAL:{ gradient: 'from-amber-600 to-orange-700',  badge: 'bg-amber-100 text-amber-800',   emoji: '🛕', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  TOUR_TRAVEL:       { gradient: 'from-teal-500 to-cyan-700',     badge: 'bg-teal-100 text-teal-800',     emoji: '🚌', durationLabel: 'd',       groupLabel: 'max',    priceLabel: 'per person' },
  FLIGHT:            { gradient: 'from-sky-500 to-blue-700',      badge: 'bg-sky-100 text-sky-800',       emoji: '✈️', durationLabel: 'h flight', groupLabel: 'seats',  priceLabel: 'per seat'   },
  HOTEL:             { gradient: 'from-rose-500 to-pink-700',     badge: 'bg-rose-100 text-rose-800',     emoji: '🏨', durationLabel: ' night min', groupLabel: 'guests', priceLabel: 'per night'  },
  BUS:               { gradient: 'from-indigo-500 to-violet-700', badge: 'bg-indigo-100 text-indigo-800', emoji: '🚍', durationLabel: 'h journey', groupLabel: 'seats',  priceLabel: 'per seat'   },
};

const FALLBACK_STYLE = { gradient: 'from-gray-600 to-gray-800', badge: 'bg-gray-100 text-gray-800', emoji: '🌏', durationLabel: 'd', groupLabel: 'max', priceLabel: '' };

interface Props {
  product: ProductCardType;
}

export default function ProductCard({ product }: Props) {
  const style = CATEGORY_STYLES[product.category] ?? FALLBACK_STYLE;
  const { visitorType } = useNationality();
  const nextDep = product.departures[0];
  const slots   = nextDep ? availableSlots(nextDep.totalSlots, nextDep.bookedSlots) : null;

  // Pick NPR or USD price based on selected visitor type
  const isInternational = visitorType === 'international';
  const nepaliPrice   = nextDep?.priceAmount ?? product.priceAmount;
  const nepaliCur     = product.priceCurrency;
  const foreignPriceRaw = nextDep?.foreignPriceAmount ?? product.foreignPriceAmount ?? null;

  let displayPrice: number;
  let displayCurrency: string;
  let noForeignPrice = false;

  if (isInternational) {
    if (foreignPriceRaw !== null) {
      displayPrice    = foreignPriceRaw;
      displayCurrency = 'USD';
    } else {
      displayPrice    = nepaliPrice;
      displayCurrency = nepaliCur;
      noForeignPrice  = true;
    }
  } else {
    displayPrice    = nepaliPrice;
    displayCurrency = nepaliCur;
  }

  return (
    <Link
      href={`/catalog/${product.slug}`}
      className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-md hover:border-red-100 transition-all overflow-hidden flex flex-col"
    >
      {/* Image / category banner */}
      <div className={`relative h-40 bg-gradient-to-br ${style.gradient} flex items-center justify-center`}>
        {product.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.images[0]}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-5xl opacity-80">{style.emoji}</span>
        )}

        {/* Category badge */}
        <span className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${style.badge}`}>
          {product.category.replace(/_/g, ' ')}
        </span>

        {/* Low availability warning */}
        {slots !== null && slots > 0 && slots <= 3 && (
          <span className="absolute top-3 right-12 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-500 text-white">
            {slots === 1 ? 'Last spot!' : `${slots} spots left`}
          </span>
        )}
        {slots === 0 && (
          <span className="absolute top-3 right-12 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-800 text-white">
            Sold out
          </span>
        )}

        {/* Wishlist heart */}
        <WishlistButton packageId={product.id} className="absolute top-2.5 right-2.5" />
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug mb-1">
          {product.title}
        </h3>

        <p className="text-xs text-gray-500 mb-3 flex items-center gap-1">
          <span>📍</span>
          {product.location}
        </p>

        {/* Key stats */}
        <div className="flex gap-3 text-xs text-gray-500 mb-4">
          <span>{product.category === 'HOTEL' ? '🛏' : product.category === 'BUS' ? '⏱' : '🗓'} {product.durationDays}{style.durationLabel}</span>
          <span>{product.category === 'BUS' || product.category === 'FLIGHT' ? '💺' : '👥'} {product.maxGroupSize} {style.groupLabel}</span>
        </div>

        <div className="mt-auto flex items-end justify-between">
          <div>
            <p className="text-xs text-gray-400">{style.priceLabel ? `From / ${style.priceLabel}` : 'From'}</p>
            <p className="text-base font-bold text-gray-900">
              {formatPrice(displayPrice, displayCurrency)}
            </p>
            {noForeignPrice && (
              <p className="text-[10px] text-amber-600 font-medium mt-0.5">NPR shown · contact for USD</p>
            )}
          </div>

          {nextDep && (
            <div className="text-right">
              <p className="text-xs text-gray-400">Next</p>
              <p className="text-xs font-medium text-gray-700">{formatDate(nextDep.startDate)}</p>
            </div>
          )}
        </div>

      </div>
    </Link>
  );
}
