'use client';

import { useState } from 'react';
import HomeSearchWidget from './home-search-widget';

type Tab = 'tours' | 'flights' | 'hotels' | 'buses';

// ─────────────────────────────────────────────────────────────────────────────
// HERO IMAGES
// Drop your photos into  apps/web/public/hero/  with these exact filenames:
//
//   tours.jpg    — scenic Nepal landscape / trekking photo
//   flights.jpg  — airplane / sky photo
//   hotels.jpg   — hotel lobby or mountain-view room photo
//   buses.jpg    — bus on a scenic Nepal road
//
// If a file is missing the coloured gradient below is used as fallback.
// You can also use external URLs — just replace the path string below.
// ─────────────────────────────────────────────────────────────────────────────
const HERO_IMAGES: Record<Tab, string> = {
  tours:   '/hero/tours.jpg',
  flights: '/hero/flights.jpg',
  hotels:  '/hero/hotels.jpg',
  buses:   '/hero/buses.jpg',
};

const GRADIENTS: Record<Tab, string> = {
  tours:   'linear-gradient(135deg, #052e16 0%, #064e3b 50%, #0f4c39 100%)',
  flights: 'linear-gradient(135deg, #0c1445 0%, #0c4a6e 50%, #1e3a8a 100%)',
  hotels:  'linear-gradient(135deg, #431407 0%, #7c2d12 50%, #92400e 100%)',
  buses:   'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #292524 100%)',
};

const CONTENT: Record<Tab, { heading: string; sub: string }> = {
  tours:   { heading: "Discover Nepal's Wonders",   sub: 'Book treks, expeditions, and tours from verified local operators.' },
  flights: { heading: "Fly Across Nepal's Peaks",   sub: 'Book domestic and international flights with ease.' },
  hotels:  { heading: "Stay in Style Across Nepal", sub: 'Find hotels, lodges, and resorts in top Himalayan destinations.' },
  buses:   { heading: "Travel Nepal by Road",        sub: 'Comfortable bus routes connecting cities, mountains, and valleys.' },
};

const VALID_TABS: Tab[] = ['tours', 'flights', 'hotels', 'buses'];

export default function HeroSection({ initialTab }: { initialTab?: string }) {
  const [activeTab, setActiveTab] = useState<Tab>(
    VALID_TABS.includes(initialTab as Tab) ? (initialTab as Tab) : 'tours',
  );
  const content = CONTENT[activeTab];

  return (
    <section className="relative text-white overflow-hidden min-h-[480px]">

      {/* Background layers — one per tab, crossfade on switch */}
      {VALID_TABS.map((tab) => (
        <div
          key={tab}
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: activeTab === tab ? 1 : 0 }}
        >
          {/* Solid gradient fallback (always present behind the photo) */}
          <div
            className="absolute inset-0"
            style={{ background: GRADIENTS[tab] }}
          />

          {/* Hero photo — hidden via onError if the file doesn't exist yet */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGES[tab]}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />

          {/* Dark scrim so white text stays readable over any photo */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/40 to-black/20" />
        </div>
      ))}

      {/* Subtle grid texture */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.3) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.3) 1px,transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-3 sm:px-6 py-10 sm:py-16 md:py-24 flex flex-col items-center text-center">
        <div className="max-w-2xl mb-8 transition-all duration-500">
          <p className="text-red-400 font-bold text-xs sm:text-sm uppercase tracking-widest mb-3">
            Nepal&apos;s #1 Travel &amp; Booking Marketplace
          </p>
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold leading-tight mb-4 drop-shadow-lg">
            {content.heading}
          </h1>
          <p className="text-base sm:text-lg text-gray-200 leading-relaxed drop-shadow">
            {content.sub}
          </p>
        </div>

        <div className="w-full max-w-6xl">
          <HomeSearchWidget initialTab={initialTab} onTabChange={setActiveTab} />
        </div>
      </div>

      {/* Fade to white for the sections below */}
      <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-white to-transparent pointer-events-none" />
    </section>
  );
}
