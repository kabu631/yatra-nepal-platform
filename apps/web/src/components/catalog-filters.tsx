'use client';

import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ServiceCategory } from '@yatra/shared';

const TOUR_CATEGORIES: ServiceCategory[] = [
  ServiceCategory.TREKKING,
  ServiceCategory.EXPEDITION,
  ServiceCategory.ADVENTURE,
  ServiceCategory.TOUR_PACKAGE,
  ServiceCategory.SPIRITUAL_CULTURAL,
  ServiceCategory.TOUR_TRAVEL,
];

const CATEGORY_LABELS: Partial<Record<ServiceCategory, string>> = {
  [ServiceCategory.TREKKING]:          'Trekking',
  [ServiceCategory.EXPEDITION]:        'Expeditions',
  [ServiceCategory.ADVENTURE]:         'Adventure',
  [ServiceCategory.TOUR_PACKAGE]:      'Tour Packages',
  [ServiceCategory.SPIRITUAL_CULTURAL]:'Spiritual & Cultural',
  [ServiceCategory.TOUR_TRAVEL]:       'Tours & Travel',
};

const RATING_OPTIONS = [
  { label: '5 stars',        value: '5' },
  { label: '4 stars and more', value: '4' },
  { label: '3 stars and more', value: '3' },
  { label: '2 stars and more', value: '2' },
  { label: '1 stars and more', value: '1' },
];

const MAX_SLIDER_NPR = 100_000;

interface Props {
  currentCategory?: string;
  currentLocation?: string;
  currentMinPrice?: string;
  currentMaxPrice?: string;
  currentMinDays?: string;
  currentMaxDays?: string;
  currentDepartureFrom?: string;
  currentDepartureTo?: string;
}

export default function CatalogFilters({
  currentCategory,
  currentLocation,
  currentMinPrice,
  currentMaxPrice,
  currentMinDays,
  currentMaxDays,
  currentDepartureFrom,
  currentDepartureTo,
}: Props) {
  const router       = useRouter();
  const pathname     = usePathname();
  const searchParams = useSearchParams();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [minNpr, setMinNpr] = useState(
    currentMinPrice ? String(Math.round(parseInt(currentMinPrice) / 100)) : '0',
  );
  const [maxNpr, setMaxNpr] = useState(
    currentMaxPrice ? String(Math.round(parseInt(currentMaxPrice) / 100)) : String(MAX_SLIDER_NPR),
  );
  const [minRating, setMinRating] = useState('');

  const minVal = parseInt(minNpr) || 0;
  const maxVal = parseInt(maxNpr) || MAX_SLIDER_NPR;

  function clampMin(v: number) {
    return Math.max(0, Math.min(v, maxVal));
  }
  function clampMax(v: number) {
    return Math.max(minVal, Math.min(v, MAX_SLIDER_NPR));
  }

  function buildParams(overrides: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams(searchParams.toString());
    const set = (key: string, val: string | undefined) => {
      if (val) params.set(key, val); else params.delete(key);
    };
    set('category',      overrides.category      ?? currentCategory);
    set('location',      overrides.location      ?? (currentLocation || undefined));
    set('minPrice',      overrides.minPrice      ?? (minNpr && minNpr !== '0' ? String(parseInt(minNpr) * 100) : undefined));
    set('maxPrice',      overrides.maxPrice      ?? (maxNpr && maxNpr !== String(MAX_SLIDER_NPR) ? String(parseInt(maxNpr) * 100) : undefined));
    set('minDays',       overrides.minDays       ?? currentMinDays);
    set('maxDays',       overrides.maxDays       ?? currentMaxDays);
    set('departureFrom', overrides.departureFrom ?? currentDepartureFrom);
    set('departureTo',   overrides.departureTo   ?? currentDepartureTo);
    params.delete('page');
    return params;
  }

  function navigate(overrides: Record<string, string | undefined> = {}) {
    router.push(`${pathname}?${buildParams(overrides).toString()}`);
  }

  function applyFilters() { navigate({}); }

  function clearAll() {
    setMinNpr('0');
    setMaxNpr(String(MAX_SLIDER_NPR));
    setMinRating('');
    const params = new URLSearchParams(searchParams.toString());
    ['category','location','minPrice','maxPrice','minDays','maxDays','departureFrom','departureTo','page']
      .forEach((k) => params.delete(k));
    router.push(`${pathname}?${params.toString()}`);
  }

  const hasActiveFilters = !!(currentCategory || currentLocation || currentMinPrice || currentMaxPrice);

  return (
    <div>
      {/* Mobile toggle */}
      <button
        className="lg:hidden w-full flex items-center justify-between py-1 mb-3 text-sm font-semibold text-gray-700"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-expanded={mobileOpen}
      >
        <span className="flex items-center gap-2">
          Filter By
          {hasActiveFilters && (
            <span className="bg-red-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
              Active
            </span>
          )}
        </span>
        <span className="text-gray-400 text-xs">{mobileOpen ? '▲' : '▼'}</span>
      </button>

      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block space-y-6`}>

        {/* Heading */}
        <div className="hidden lg:block">
          <h2 className="text-base font-bold text-gray-900">Filter By</h2>
          <div className="mt-2 border-t border-gray-200" />
        </div>

        {/* Category */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-2">Category</h3>
          <div className="flex flex-col gap-0.5">
            <button
              onClick={() => navigate({ category: undefined })}
              className={`text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${
                !currentCategory ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              All experiences
            </button>
            {TOUR_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => navigate({ category: cat })}
                className={`text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${
                  currentCategory === cat ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Price Range (NPR)</h3>

          {/* Slider */}
          <div className="relative mb-3">
            <input
              type="range"
              min={0}
              max={MAX_SLIDER_NPR}
              value={maxVal}
              onChange={(e) => setMaxNpr(e.target.value)}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-red-600"
              style={{
                background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${(maxVal / MAX_SLIDER_NPR) * 100}%, #e5e7eb ${(maxVal / MAX_SLIDER_NPR) * 100}%, #e5e7eb 100%)`,
              }}
            />
          </div>

          {/* Min / Max inputs with +/- buttons */}
          <div className="flex items-center gap-2">
            {/* Min */}
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden flex-1">
              <input
                type="number"
                value={minNpr}
                onChange={(e) => setMinNpr(String(clampMin(parseInt(e.target.value) || 0)))}
                className="w-full px-2 py-1.5 text-sm text-center focus:outline-none"
                min={0}
              />
              <div className="flex flex-col border-l border-gray-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setMinNpr(String(clampMin(minVal - 1000)))}
                  className="px-1.5 py-0.5 text-gray-500 hover:bg-gray-50 text-xs leading-none border-b border-gray-200"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setMinNpr(String(clampMin(minVal + 1000)))}
                  className="px-1.5 py-0.5 text-gray-500 hover:bg-gray-50 text-xs leading-none"
                >
                  +
                </button>
              </div>
            </div>

            <span className="text-gray-400 text-xs shrink-0">—</span>

            {/* Max */}
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden flex-1">
              <input
                type="number"
                value={maxNpr}
                onChange={(e) => setMaxNpr(String(clampMax(parseInt(e.target.value) || 0)))}
                className="w-full px-2 py-1.5 text-sm text-center focus:outline-none"
                max={MAX_SLIDER_NPR}
              />
              <div className="flex flex-col border-l border-gray-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setMaxNpr(String(clampMax(maxVal - 1000)))}
                  className="px-1.5 py-0.5 text-gray-500 hover:bg-gray-50 text-xs leading-none border-b border-gray-200"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setMaxNpr(String(clampMax(maxVal + 1000)))}
                  className="px-1.5 py-0.5 text-gray-500 hover:bg-gray-50 text-xs leading-none"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Rating */}
        <div>
          <h3 className="text-sm font-semibold text-gray-800 mb-2">Rating</h3>
          <div className="flex flex-col gap-2">
            {RATING_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="rating"
                  value={opt.value}
                  checked={minRating === opt.value}
                  onChange={() => setMinRating(opt.value)}
                  className="w-4 h-4 text-red-600 border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">
                  {opt.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Apply / Clear */}
        <div className="flex gap-2">
          <button
            onClick={applyFilters}
            className="flex-1 border border-gray-300 hover:border-red-500 hover:text-red-600 text-gray-700 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            Apply Filter
          </button>
          <button
            onClick={clearAll}
            className="flex-1 border border-gray-300 hover:border-gray-400 text-gray-600 hover:text-gray-800 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            Clear Filter
          </button>
        </div>

        {/* Transport shortcuts */}
        <div className="pt-2 border-t border-gray-100 space-y-2">
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Flights · Buses · Hotels
          </h3>
          <Link
            href="/flights"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-medium transition-colors group"
          >
            <span className="flex items-center gap-2"><span className="text-base">✈️</span> Search Flights</span>
            <span className="text-sky-400 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
          <Link
            href="/buses"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-medium transition-colors group"
          >
            <span className="flex items-center gap-2"><span className="text-base">🚌</span> Search Buses</span>
            <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
          <Link
            href="/hotels"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-medium transition-colors group"
          >
            <span className="flex items-center gap-2"><span className="text-base">🏨</span> Search Hotels</span>
            <span className="text-rose-400 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
