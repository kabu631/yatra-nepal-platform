'use client';

import Link from 'next/link';
import type { ProductCard } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { useNationality } from '@/context/nationality';

interface Props {
  packages: ProductCard[];
}

export default function HomeFeaturedPackages({ packages }: Props) {
  const { visitorType } = useNationality();
  if (packages.length === 0) return null;

  return (
    <section className="bg-[#F8FAFC] py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#FF5B00]/20">
              Handcrafted Itineraries
            </div>
            <h2 className="text-2xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight">
              Featured Tour Packages
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              All-inclusive hassle-free packages — local guide, boutique stay, &amp; mountain transport included.
            </p>
          </div>
          <Link
            href="/catalog?category=TOUR_PACKAGE"
            className="hidden sm:inline-flex items-center gap-1 text-sm font-extrabold text-[#FF5B00] hover:underline whitespace-nowrap uppercase tracking-wider"
          >
            <span>Browse All Packages</span>
            <span>→</span>
          </Link>
        </div>

        {/* Package Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {packages.map((pkg) => {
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
                className="group bg-white rounded-none border border-slate-200 theme-card-shadow theme-card-hover overflow-hidden flex flex-col"
              >
                {/* Image Banner */}
                <div className="relative h-52 bg-[#19284D] overflow-hidden">
                  {pkg.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={pkg.images[0]}
                      alt={pkg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#19284D] to-[#0A1C36] text-[#FF5B00]">
                      <svg className="w-12 h-12 text-[#FF5B00]/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}

                  {/* Dark scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#19284D]/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

                  {/* Duration Badge */}
                  <span className="absolute bottom-3 left-3 bg-[#19284D]/90 text-white text-[11px] font-extrabold px-3 py-1 rounded-none border border-slate-700 shadow-sm uppercase tracking-wider">
                    {pkg.durationDays} Days
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-1 text-xs text-[#FF5B00] font-extrabold mb-1.5 uppercase tracking-wider">
                      <svg className="w-3.5 h-3.5 shrink-0 text-[#FF5B00]" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      <span className="truncate">{pkg.location}</span>
                    </div>

                    <h3 className="font-heading font-bold text-[#19284D] text-lg group-hover:text-[#FF5B00] transition-colors line-clamp-2 leading-snug mb-2">
                      {pkg.title}
                    </h3>

                    {/* Highlights list */}
                    {pkg.highlights.length > 0 && (
                      <ul className="space-y-1 my-3">
                        {pkg.highlights.slice(0, 2).map((h, i) => (
                          <li key={i} className="flex items-center gap-1.5 text-xs text-slate-500">
                            <span className="text-[#FF5B00] shrink-0 font-bold">✓</span>
                            <span className="line-clamp-1">{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Pricing Footer */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">Starting from</p>
                      <p className="text-base font-extrabold text-[#19284D]">{formatPrice(price, curr)}</p>
                    </div>
                    <span className="text-xs font-extrabold bg-[#FF5B00] hover:bg-[#e05000] text-white px-4 py-2 rounded-none transition-colors shadow-sm uppercase tracking-wider">
                      Book →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <Link
          href="/catalog?category=TOUR_PACKAGE"
          className="sm:hidden mt-6 block text-center text-sm font-extrabold text-[#FF5B00] hover:underline"
        >
          Browse All Packages →
        </Link>
      </div>
    </section>
  );
}
