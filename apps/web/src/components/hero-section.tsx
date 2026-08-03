'use client';

import { useState } from 'react';
import HomeSearchWidget from './home-search-widget';

type Tab = 'tours' | 'flights' | 'hotels' | 'buses';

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

const CONTENT: Record<Tab, { heading: string; sub: string; badge: string }> = {
  tours:   { badge: "NEPAL'S PREMIER EXPEDITION MARKETPLACE", heading: "Explore Nepal's Majestic Wonders", sub: 'Handcrafted Himalayan treks, mountain expeditions, and cultural tours from verified local experts.' },
  flights: { badge: "DOMESTIC & HIMALAYAN FLIGHTS", heading: "Fly High Across Mountain Peaks", sub: 'Seamless flight bookings connecting Kathmandu, Pokhara, Lukla, Jomsom, and international hubs.' },
  hotels:  { badge: "LUXURY MOUNTAIN RESORTS & LODGES", heading: "Stay in Extraordinary Style", sub: 'Discover boutique hotels, eco-lodges, and luxury mountain resorts with panoramic Himalayan views.' },
  buses:   { badge: "DELUXE SCENIC ROAD TRAVEL", heading: "Journey Nepal by Express Coach", sub: 'Comfortable tourist bus routes connecting major cities, trekking hubs, and scenic lake valleys.' },
};

const VALID_TABS: Tab[] = ['tours', 'flights', 'hotels', 'buses'];

export default function HeroSection({ initialTab }: { initialTab?: string }) {
  const [activeTab, setActiveTab] = useState<Tab>(
    VALID_TABS.includes(initialTab as Tab) ? (initialTab as Tab) : 'tours',
  );
  const content = CONTENT[activeTab];

  return (
    <section className="relative text-white overflow-hidden min-h-[560px] lg:min-h-[620px] flex flex-col justify-between">

      {/* Background layers — crossfade cross-tab transition */}
      {VALID_TABS.map((tab) => (
        <div
          key={tab}
          aria-hidden="true"
          className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
          style={{ opacity: activeTab === tab ? 1 : 0 }}
        >
          {/* Gradient backdrop */}
          <div
            className="absolute inset-0"
            style={{ background: GRADIENTS[tab] }}
          />

          {/* Hero background image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGES[tab]}
            alt=""
            className="absolute inset-0 w-full h-full object-cover scale-105 transition-transform duration-10000 ease-out"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />

          {/* Scrim Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950/80" />
        </div>
      ))}

      {/* Main Content Area */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 md:pt-20 pb-16 w-full flex flex-col items-center text-center">
        
        {/* Top Floating Badge */}
        <div className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-1.5 bg-[#FF5B00] text-white text-[10px] sm:text-xs font-extrabold uppercase tracking-widest mb-4 sm:mb-5 shadow-lg shadow-[#FF5B00]/20 max-w-full">
          <span className="truncate">{content.badge}</span>
        </div>

        {/* Dynamic Heading */}
        <h1 className="max-w-4xl text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-heading font-bold leading-[1.15] mb-4 sm:mb-5 tracking-tight text-white drop-shadow-md">
          {content.heading}
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl text-sm sm:text-lg text-slate-200 leading-relaxed font-normal mb-6 sm:mb-8 drop-shadow">
          {content.sub}
        </p>

        {/* Search Widget Container */}
        <div className="w-full max-w-5xl">
          <HomeSearchWidget initialTab={initialTab} onTabChange={setActiveTab} />
        </div>

        {/* Trust Badges Bar */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs sm:text-sm text-slate-200 font-bold">
          <div className="flex items-center gap-2 bg-[#19284D]/90 backdrop-blur-md px-4 py-2 border border-slate-700 shadow-md">
            <span className="text-[#FF5B00] font-extrabold">4.9/5 RATING</span>
            <span className="text-white">• 2,400+ Verified Reviews</span>
          </div>
          <div className="flex items-center gap-2 bg-[#19284D]/90 backdrop-blur-md px-4 py-2 border border-slate-700 shadow-md">
            <svg className="w-4 h-4 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <span>100% Verified Operators</span>
          </div>
          <div className="flex items-center gap-2 bg-[#19284D]/90 backdrop-blur-md px-4 py-2 border border-slate-700 shadow-md">
            <svg className="w-4 h-4 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span>Instant Booking Confirmation</span>
          </div>
        </div>

      </div>

      {/* Bottom Curve Blend */}
      <div className="relative h-12 bg-gradient-to-t from-[#F5F7FA] to-transparent pointer-events-none" />
    </section>
  );
}
