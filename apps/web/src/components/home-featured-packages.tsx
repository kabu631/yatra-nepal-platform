'use client';

import Link from 'next/link';
import type { ProductCard } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useNationality } from '@/context/nationality';

const CAT_STYLE: Record<string, { gradient: string; emoji: string }> = {
  TOUR_PACKAGE:      { gradient: 'from-blue-600  to-blue-900',    emoji: '🗺️' },
  TREKKING:          { gradient: 'from-green-700 to-green-900',   emoji: '🥾' },
  EXPEDITION:        { gradient: 'from-purple-700 to-purple-900', emoji: '⛰️' },
  ADVENTURE:         { gradient: 'from-orange-500 to-red-700',    emoji: '🧗' },
  SPIRITUAL_CULTURAL:{ gradient: 'from-amber-600 to-orange-700',  emoji: '🛕' },
  TOUR_TRAVEL:       { gradient: 'from-teal-500  to-cyan-700',    emoji: '🚌' },
};

interface Props {
  packages: ProductCard[];
}

export default function HomeFeaturedPackages({ packages }: Props) {
  const { visitorType } = useNationality();
  if (packages.length === 0) return null;

  return (
    <section className="bg-gray-50 border-t border-b border-gray-100 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Curated Experiences</p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Quick &amp; Easy Tour Packages</h2>
            <p className="text-sm text-gray-500 mt-1">Everything arranged — guide, accommodation, transport. Just show up.</p>
          </div>
          <Link href="/catalog?category=TOUR_PACKAGE" className="hidden sm:block text-sm font-semibold text-red-600 hover:underline whitespace-nowrap">
            All packages →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {packages.map((pkg) => {
            const style = CAT_STYLE[pkg.category] ?? { gradient: 'from-gray-600 to-gray-800', emoji: '🌏' };
            const dep   = pkg.departures[0];
            const localPrice = dep?.priceAmount ?? pkg.priceAmount;
            const localCurrency = dep?.priceAmount != null ? dep.priceCurrency : pkg.priceCurrency;
            const foreignPrice = dep?.foreignPriceAmount ?? pkg.foreignPriceAmount;
            const showForeign = visitorType === 'international' && foreignPrice !== null;
            const price = showForeign ? foreignPrice : localPrice;
            const curr  = showForeign ? 'USD' : localCurrency;

            return (
              <Link
                key={pkg.id}
                href={`/catalog/${pkg.slug}`}
                className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col"
              >
                {/* Image / banner */}
                <div className={`relative h-44 bg-gradient-to-br ${style.gradient} flex items-center justify-center`}>
                  {pkg.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pkg.images[0]} alt={pkg.title} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-6xl opacity-80">{style.emoji}</span>
                  )}
                  {/* Duration badge */}
                  <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
                    🗓 {pkg.durationDays} days
                  </span>
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-bold text-gray-900 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug mb-1 text-sm">
                    {pkg.title}
                  </h3>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mb-3">
                    <span>📍</span> {pkg.location}
                  </p>

                  {/* Highlights */}
                  {pkg.highlights.length > 0 && (
                    <ul className="space-y-0.5 mb-3">
                      {pkg.highlights.slice(0, 2).map((h, i) => (
                        <li key={i} className="flex items-center gap-1.5 text-xs text-gray-500">
                          <span className="text-green-500 shrink-0">✓</span>
                          <span className="line-clamp-1">{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-auto pt-3 border-t border-gray-50 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-semibold tracking-wider">From</p>
                      <p className="text-base font-extrabold text-gray-900">{formatPrice(price, curr)}</p>
                    </div>
                    <span className="text-xs font-semibold text-red-600 group-hover:underline">Book now →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <Link href="/catalog?category=TOUR_PACKAGE" className="sm:hidden mt-5 block text-center text-sm font-semibold text-red-600 hover:underline">
          Browse all packages →
        </Link>
      </div>
    </section>
  );
}
