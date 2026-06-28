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

interface Props {
  currentCategory?: string;
  currentLocation?: string;
  /** Raw URL value — stored in paisa, displayed converted to NPR in input */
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
  const router   = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Inputs shown in NPR; URL params stored in paisa
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location,       setLocation]       = useState(currentLocation ?? '');
  const [minNpr,         setMinNpr]         = useState(
    currentMinPrice ? String(Math.round(parseInt(currentMinPrice) / 100)) : '',
  );
  const [maxNpr,         setMaxNpr]         = useState(
    currentMaxPrice ? String(Math.round(parseInt(currentMaxPrice) / 100)) : '',
  );
  const [minDays,        setMinDays]        = useState(currentMinDays ?? '');
  const [maxDays,        setMaxDays]        = useState(currentMaxDays ?? '');
  const [departureFrom,  setDepartureFrom]  = useState(currentDepartureFrom ?? '');
  const [departureTo,    setDepartureTo]    = useState(currentDepartureTo ?? '');

  function buildParams(overrides: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams(searchParams.toString());
    const set = (key: string, val: string | undefined) => {
      if (val) params.set(key, val); else params.delete(key);
    };
    set('category',      overrides.category      ?? currentCategory);
    set('location',      overrides.location      ?? (location || undefined));
    set('minPrice',      overrides.minPrice      ?? (minNpr ? String(parseInt(minNpr) * 100) : undefined));
    set('maxPrice',      overrides.maxPrice      ?? (maxNpr ? String(parseInt(maxNpr) * 100) : undefined));
    set('minDays',       overrides.minDays       ?? (minDays || undefined));
    set('maxDays',       overrides.maxDays       ?? (maxDays || undefined));
    set('departureFrom', overrides.departureFrom ?? (departureFrom || undefined));
    set('departureTo',   overrides.departureTo   ?? (departureTo   || undefined));
    params.delete('page');
    return params;
  }

  function navigate(overrides: Record<string, string | undefined> = {}) {
    router.push(`${pathname}?${buildParams(overrides).toString()}`);
  }

  function setCategory(cat: string | undefined) {
    navigate({ category: cat });
  }

  function applyFilters() {
    navigate({});
  }

  function clearAll() {
    setLocation(''); setMinNpr(''); setMaxNpr('');
    setMinDays(''); setMaxDays(''); setDepartureFrom(''); setDepartureTo('');
    const params = new URLSearchParams(searchParams.toString());
    ['category','location','minPrice','maxPrice','minDays','maxDays','departureFrom','departureTo','page'].forEach((k) => params.delete(k));
    router.push(`${pathname}?${params.toString()}`);
  }

  const hasActiveFilters = !!(currentCategory || currentLocation || currentMinPrice || currentMaxPrice || currentMinDays || currentMaxDays || currentDepartureFrom || currentDepartureTo);

  return (
    <div>
      {/* Mobile toggle — hidden on lg+ where sidebar is always visible */}
      <button
        className="lg:hidden w-full flex items-center justify-between py-1 mb-2 text-sm font-semibold text-gray-700"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-expanded={mobileOpen}
      >
        <span className="flex items-center gap-2">
          <span>🔧</span>
          Filters
          {hasActiveFilters && (
            <span className="bg-red-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none">
              Active
            </span>
          )}
        </span>
        <span className="text-gray-400 text-xs">{mobileOpen ? '▲ Hide' : '▼ Show'}</span>
      </button>

      {/* Filter body — toggleable on mobile, always visible on lg+ */}
      <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block space-y-6`}>
      {/* Category */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Category</h3>
        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => setCategory(undefined)}
            className={`text-left text-sm px-3 py-2 rounded-lg transition-colors ${
              !currentCategory ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            All experiences
          </button>
          {TOUR_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`text-left text-sm px-3 py-2 rounded-lg transition-colors ${
                currentCategory === cat ? 'bg-red-50 text-red-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Location</h3>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          placeholder="e.g. Pokhara"
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      {/* Price range (NPR) */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Price (NPR)</h3>
        <div className="flex gap-2">
          <input
            type="number"
            value={minNpr}
            onChange={(e) => setMinNpr(e.target.value)}
            placeholder="Min"
            min={0}
            className="w-1/2 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <input
            type="number"
            value={maxNpr}
            onChange={(e) => setMaxNpr(e.target.value)}
            placeholder="Max"
            min={0}
            className="w-1/2 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
      </div>

      {/* Duration (days) */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Duration (days)</h3>
        <div className="flex gap-2">
          <input
            type="number"
            value={minDays}
            onChange={(e) => setMinDays(e.target.value)}
            placeholder="Min"
            min={1}
            className="w-1/2 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <input
            type="number"
            value={maxDays}
            onChange={(e) => setMaxDays(e.target.value)}
            placeholder="Max"
            min={1}
            className="w-1/2 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
      </div>

      {/* Departure date range */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Departure date</h3>
        <div className="space-y-1.5">
          <div>
            <label className="text-xs text-gray-500 mb-0.5 block">From</label>
            <input
              type="date"
              value={departureFrom}
              onChange={(e) => setDepartureFrom(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 mb-0.5 block">To</label>
            <input
              type="date"
              value={departureTo}
              onChange={(e) => setDepartureTo(e.target.value)}
              min={departureFrom || undefined}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>
      </div>

      {/* Apply / Clear */}
      <div className="space-y-2">
        <button
          onClick={applyFilters}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          Apply filters
        </button>
        <button
          onClick={clearAll}
          className="w-full text-gray-500 hover:text-gray-700 py-2 text-sm transition-colors"
        >
          Clear all
        </button>
      </div>

      {/* Transport & Stays — dedicated search pages */}
      <div className="pt-2 border-t border-gray-100 space-y-2">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Flights · Buses · Hotels
        </h3>
        <Link
          href="/flights"
          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-sm font-medium transition-colors group"
        >
          <span className="flex items-center gap-2">
            <span className="text-base">✈️</span>
            Search Flights
          </span>
          <span className="text-sky-400 group-hover:translate-x-0.5 transition-transform">→</span>
        </Link>
        <Link
          href="/buses"
          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-medium transition-colors group"
        >
          <span className="flex items-center gap-2">
            <span className="text-base">🚌</span>
            Search Buses
          </span>
          <span className="text-indigo-400 group-hover:translate-x-0.5 transition-transform">→</span>
        </Link>
        <Link
          href="/hotels"
          className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-medium transition-colors group"
        >
          <span className="flex items-center gap-2">
            <span className="text-base">🏨</span>
            Search Hotels
          </span>
          <span className="text-rose-400 group-hover:translate-x-0.5 transition-transform">→</span>
        </Link>
      </div>
      </div> {/* end toggleable filter body */}
    </div>
  );
}
