'use client';

import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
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

function safeNpr(val?: string, defaultVal = 0): number {
  if (!val) return defaultVal;
  const num = parseInt(val, 10);
  return isNaN(num) ? defaultVal : Math.round(num / 100);
}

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
  const [minNpr, setMinNpr] = useState(() => String(safeNpr(currentMinPrice, 0)));
  const [maxNpr, setMaxNpr] = useState(() => String(safeNpr(currentMaxPrice, MAX_SLIDER_NPR)));
  const [minRating, setMinRating] = useState('');

  useEffect(() => {
    setMinNpr(String(safeNpr(currentMinPrice, 0)));
    setMaxNpr(String(safeNpr(currentMaxPrice, MAX_SLIDER_NPR)));
  }, [currentMinPrice, currentMaxPrice]);

  const rawMin = parseInt(minNpr, 10);
  const rawMax = parseInt(maxNpr, 10);
  const minVal = !isNaN(rawMin) ? rawMin : 0;
  const maxVal = !isNaN(rawMax) ? rawMax : MAX_SLIDER_NPR;

  function clampMin(v: number) {
    return Math.max(0, Math.min(v, maxVal));
  }
  function clampMax(v: number) {
    return Math.max(minVal, Math.min(v, MAX_SLIDER_NPR));
  }

  function buildParams(overrides: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams(searchParams.toString());
    const setOrDelete = (key: string, val: string | undefined) => {
      if (val) params.set(key, val); else params.delete(key);
    };

    setOrDelete('category',      'category' in overrides ? overrides.category : currentCategory);
    setOrDelete('location',      'location' in overrides ? overrides.location : (currentLocation || undefined));
    setOrDelete('minPrice',      'minPrice' in overrides ? overrides.minPrice : (minNpr && minNpr !== '0' ? String(parseInt(minNpr) * 100) : undefined));
    setOrDelete('maxPrice',      'maxPrice' in overrides ? overrides.maxPrice : (maxNpr && maxNpr !== String(MAX_SLIDER_NPR) ? String(parseInt(maxNpr) * 100) : undefined));
    setOrDelete('minDays',       'minDays' in overrides ? overrides.minDays : currentMinDays);
    setOrDelete('maxDays',       'maxDays' in overrides ? overrides.maxDays : currentMaxDays);
    setOrDelete('departureFrom', 'departureFrom' in overrides ? overrides.departureFrom : currentDepartureFrom);
    setOrDelete('departureTo',   'departureTo' in overrides ? overrides.departureTo : currentDepartureTo);
    params.delete('page');
    return params;
  }

  function navigate(overrides: Record<string, string | undefined> = {}) {
    const p = buildParams(overrides).toString();
    router.push(`${pathname}${p ? `?${p}` : ''}`);
  }

  function applyFilters() { navigate({}); }

  function clearAll() {
    setMinNpr('0');
    setMaxNpr(String(MAX_SLIDER_NPR));
    setMinRating('');
    const params = new URLSearchParams(searchParams.toString());
    ['category','location','minPrice','maxPrice','minDays','maxDays','departureFrom','departureTo','page']
      .forEach((k) => params.delete(k));
    const p = params.toString();
    router.push(`${pathname}${p ? `?${p}` : ''}`);
  }

  const hasActiveFilters = !!(currentCategory || currentLocation || currentMinPrice || currentMaxPrice);

  return (
    <div>
      {/* Mobile toggle */}
      <button
        className="lg:hidden w-full flex items-center justify-between py-2 px-3 mb-3 text-sm font-bold text-[#19284D] bg-slate-50 border border-slate-200 rounded-none"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-expanded={mobileOpen}
      >
        <span className="flex items-center gap-2">
          Filter By
          {hasActiveFilters && (
            <span className="bg-[#FF5B00] text-white text-[10px] font-extrabold rounded-none px-2 py-0.5 leading-none uppercase">
              Active
            </span>
          )}
        </span>
        <span className="text-[#19284D] text-xs">{mobileOpen ? '▲' : '▼'}</span>
      </button>

      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block space-y-6`}>

        {/* Heading */}
        <div className="hidden lg:block">
          <h2 className="text-base font-heading font-bold text-[#19284D]">Filter By</h2>
          <div className="mt-2 border-t border-slate-200" />
        </div>

        {/* Category */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#19284D] mb-2.5">Category</h3>
          <div className="flex flex-col gap-1">
            <button
              onClick={() => navigate({ category: undefined })}
              className={`text-left text-sm px-3.5 py-2 rounded-none transition-all font-semibold cursor-pointer ${
                !currentCategory
                  ? 'bg-[#FFF4EE] text-[#FF5B00] font-extrabold border-l-2 border-[#FF5B00]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#19284D]'
              }`}
            >
              All experiences
            </button>
            {TOUR_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => navigate({ category: cat })}
                className={`text-left text-sm px-3.5 py-2 rounded-none transition-all font-semibold cursor-pointer ${
                  currentCategory === cat
                    ? 'bg-[#FFF4EE] text-[#FF5B00] font-extrabold border-l-2 border-[#FF5B00]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#19284D]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Price Range */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#19284D] mb-3">Price Range (NPR)</h3>

          {/* Slider */}
          <div className="relative mb-4">
            <input
              type="range"
              min={0}
              max={MAX_SLIDER_NPR}
              value={maxVal}
              onChange={(e) => setMaxNpr(e.target.value)}
              className="w-full h-1.5 rounded-none appearance-none cursor-pointer accent-[#FF5B00]"
              style={{
                background: `linear-gradient(to right, #FF5B00 0%, #FF5B00 ${(maxVal / MAX_SLIDER_NPR) * 100}%, #e2e8f0 ${(maxVal / MAX_SLIDER_NPR) * 100}%, #e2e8f0 100%)`,
              }}
            />
          </div>

          {/* Min / Max inputs with +/- buttons */}
          <div className="flex items-center gap-2">
            {/* Min */}
            <div className="flex items-center border border-slate-200 rounded-none overflow-hidden flex-1 bg-white">
              <input
                type="number"
                value={minNpr}
                onChange={(e) => setMinNpr(String(clampMin(parseInt(e.target.value) || 0)))}
                className="w-full px-2 py-1.5 text-sm font-semibold text-[#19284D] text-center focus:outline-none"
                min={0}
              />
              <div className="flex flex-col border-l border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setMinNpr(String(clampMin(minVal - 1000)))}
                  className="px-1.5 py-0.5 text-slate-500 hover:bg-slate-100 text-xs leading-none border-b border-slate-200 font-bold"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setMinNpr(String(clampMin(minVal + 1000)))}
                  className="px-1.5 py-0.5 text-slate-500 hover:bg-slate-100 text-xs leading-none font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <span className="text-slate-400 text-xs shrink-0">—</span>

            {/* Max */}
            <div className="flex items-center border border-slate-200 rounded-none overflow-hidden flex-1 bg-white">
              <input
                type="number"
                value={maxNpr}
                onChange={(e) => setMaxNpr(String(clampMax(parseInt(e.target.value) || 0)))}
                className="w-full px-2 py-1.5 text-sm font-semibold text-[#19284D] text-center focus:outline-none"
                max={MAX_SLIDER_NPR}
              />
              <div className="flex flex-col border-l border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setMaxNpr(String(clampMax(maxVal - 1000)))}
                  className="px-1.5 py-0.5 text-slate-500 hover:bg-slate-100 text-xs leading-none border-b border-slate-200 font-bold"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => setMaxNpr(String(clampMax(maxVal + 1000)))}
                  className="px-1.5 py-0.5 text-slate-500 hover:bg-slate-100 text-xs leading-none font-bold"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Rating */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#19284D] mb-2.5">Rating</h3>
          <div className="flex flex-col gap-2">
            {RATING_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="rating"
                  value={opt.value}
                  checked={minRating === opt.value}
                  onChange={() => setMinRating(opt.value)}
                  className="w-4 h-4 accent-[#FF5B00] border-slate-300"
                />
                <span className="text-sm font-medium text-slate-600 group-hover:text-[#19284D] transition-colors">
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
            className="flex-1 bg-[#FF5B00] hover:bg-[#e05000] text-white py-2.5 rounded-none text-xs font-extrabold shadow-sm transition-all uppercase tracking-wider cursor-pointer"
          >
            Apply Filter
          </button>
          <button
            onClick={clearAll}
            className="flex-1 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 py-2.5 rounded-none text-xs font-extrabold transition-all uppercase tracking-wider cursor-pointer"
          >
            Clear Filter
          </button>
        </div>

        {/* Transport shortcuts */}
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3">
            Flights · Buses · Hotels
          </h3>
          <Link
            href="/flights"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-none bg-slate-50 hover:bg-[#19284D] text-[#19284D] hover:text-white border border-slate-200 text-xs font-bold transition-all group uppercase tracking-wider"
          >
            <span className="flex items-center gap-2">Search Flights</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
          <Link
            href="/buses"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-none bg-slate-50 hover:bg-[#19284D] text-[#19284D] hover:text-white border border-slate-200 text-xs font-bold transition-all group uppercase tracking-wider"
          >
            <span className="flex items-center gap-2">Search Buses</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
          <Link
            href="/hotels"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-none bg-slate-50 hover:bg-[#19284D] text-[#19284D] hover:text-white border border-slate-200 text-xs font-bold transition-all group uppercase tracking-wider"
          >
            <span className="flex items-center gap-2">Search Hotels</span>
            <span className="group-hover:translate-x-1 transition-transform">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
