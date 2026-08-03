'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

type Tab = 'tours' | 'flights' | 'hotels' | 'buses';

interface Props {
  initialTab?: string;
  onTabChange?: (tab: Tab) => void;
}

const INPUT_CLS =
  'w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-none focus:outline-none focus:ring-2 focus:ring-[#FF5B00] focus:bg-white text-sm font-semibold text-[#19284D] placeholder-slate-400 transition-all';

export default function HomeSearchWidget({ initialTab, onTabChange }: Props) {
  const router = useRouter();
  const validTabs: Tab[] = ['tours', 'flights', 'hotels', 'buses'];

  const [activeTab, setActiveTab] = useState<Tab>(
    validTabs.includes(initialTab as Tab) ? (initialTab as Tab) : 'tours',
  );

  function switchTab(tab: Tab) {
    setActiveTab(tab);
    onTabChange?.(tab);
  }

  // Tours
  const [tourLoc,    setTourLoc]    = useState('');
  const [tourCat,    setTourCat]    = useState('');
  const [tourBudget, setTourBudget] = useState('');

  // Flights
  const [flightType,     setFlightType]     = useState<'one-way' | 'round-trip'>('one-way');
  const [flightCategory, setFlightCategory] = useState<'domestic' | 'international'>('domestic');
  const [flightOrigin,   setFlightOrigin]   = useState('');
  const [flightDest,     setFlightDest]     = useState('');
  const [flightDepDate,  setFlightDepDate]  = useState('');
  const [flightRetDate,  setFlightRetDate]  = useState('');
  const [flightCabin,    setFlightCabin]    = useState('economy');
  const [adults,         setAdults]         = useState(1);

  // Hotels
  const [hotelLoc,      setHotelLoc]      = useState('');
  const [hotelCheckIn,  setHotelCheckIn]  = useState('');
  const [hotelCheckOut, setHotelCheckOut] = useState('');

  // Buses
  const [busFrom,    setBusFrom]    = useState('');
  const [busTo,      setBusTo]      = useState('');
  const [busDepDate, setBusDepDate] = useState('');

  const [today, setToday] = useState('');
  useEffect(() => {
    setToday(new Date().toISOString().split('T')[0]);
  }, []);

  function nextDay(d: string) {
    if (!d) return today;
    const dt = new Date(d);
    dt.setDate(dt.getDate() + 1);
    return dt.toISOString().split('T')[0];
  }

  function handleToursSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (tourLoc) p.set('location', tourLoc);
    if (tourCat) p.set('category', tourCat);
    if (tourBudget) {
      const [min, max] = tourBudget.split('-');
      if (min) p.set('minPrice', String(parseInt(min) * 100));
      if (max) p.set('maxPrice', String(parseInt(max) * 100));
    }
    router.push(`/catalog?${p}`);
  }

  function handleFlightsSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (flightOrigin) p.set('from', flightOrigin);
    if (flightDest)   p.set('to',   flightDest);
    if (flightDepDate) p.set('date', flightDepDate);
    p.set('type', flightCategory);
    if (flightCabin !== 'economy') p.set('cabin', flightCabin);
    if (adults > 1) p.set('passengers', String(adults));
    router.push(`/flights?${p}`);
  }

  function handleHotelsSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (hotelLoc)     p.set('location', hotelLoc);
    if (hotelCheckIn)  p.set('checkin',  hotelCheckIn);
    if (hotelCheckOut) p.set('checkout', hotelCheckOut);
    router.push(`/hotels?${p}`);
  }

  function handleBusesSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (busFrom)    p.set('from', busFrom);
    if (busTo)      p.set('to',   busTo);
    if (busDepDate) p.set('date', busDepDate);
    router.push(`/buses?${p}`);
  }

  return (
    <div id="search-widget" className="w-full mt-2">
      {/* ── Floating Tabs Bar ── */}
      <div className="flex gap-1 mb-0 overflow-x-auto no-scrollbar justify-start sm:justify-start w-full max-w-full pb-0">
        {(
          [
            { id: 'tours',   label: 'Tours & Treks' },
            { id: 'flights', label: 'Flights' },
            { id: 'hotels',  label: 'Luxury Hotels' },
            { id: 'buses',   label: 'Scenic Buses' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => switchTab(tab.id)}
            className={`flex items-center gap-1.5 px-2.5 sm:px-6 py-2.5 sm:py-3.5 rounded-none font-extrabold text-[10px] sm:text-sm transition-all whitespace-nowrap outline-none cursor-pointer uppercase tracking-wider shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#19284D] text-white border-t-2 border-[#FF5B00]'
                : 'bg-slate-900/80 hover:bg-[#19284D] text-slate-200 backdrop-blur-md'
            }`}
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── Form Card Container ── */}
      <div className="bg-white text-[#19284D] p-4 sm:p-6 lg:p-8 rounded-none shadow-xl border border-slate-200">

        {/* === TOURS === */}
        {activeTab === 'tours' && (
          <form onSubmit={handleToursSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-end">
            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Where to go?</label>
              <div className="relative">
                <input
                  type="text"
                  value={tourLoc}
                  onChange={(e) => setTourLoc(e.target.value)}
                  placeholder="e.g. Pokhara, Everest, Chitwan"
                  className={INPUT_CLS + ' pl-10'}
                />
                <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Tour Category</label>
              <select
                value={tourCat}
                onChange={(e) => setTourCat(e.target.value)}
                className={INPUT_CLS + ' cursor-pointer'}
              >
                <option value="">All Categories</option>
                <option value="TREKKING">Trekking &amp; Trails</option>
                <option value="EXPEDITION">Mountain Expeditions</option>
                <option value="ADVENTURE">Adventure Sports</option>
                <option value="TOUR_PACKAGE">Tour Packages</option>
                <option value="SPIRITUAL_CULTURAL">Spiritual &amp; Cultural</option>
                <option value="TOUR_TRAVEL">Day Tours</option>
              </select>
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Price Range</label>
              <select
                value={tourBudget}
                onChange={(e) => setTourBudget(e.target.value)}
                className={INPUT_CLS + ' cursor-pointer'}
              >
                <option value="">Any Budget</option>
                <option value="0-5000">Under NPR 5,000</option>
                <option value="5000-20000">NPR 5,000 – 20,000</option>
                <option value="20000-50000">NPR 20,000 – 50,000</option>
                <option value="50000-150000">NPR 50,000 – 1.5 Lakh</option>
                <option value="150000-9999999">Over NPR 1.5 Lakh</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold py-3.5 px-6 rounded-none transition-all shadow-md shadow-[#FF5B00]/20 text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap uppercase tracking-wider"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>SEARCH TOURS</span>
            </button>
          </form>
        )}

        {/* === FLIGHTS === */}
        {activeTab === 'flights' && (
          <form onSubmit={handleFlightsSubmit} className="space-y-4 text-left">
            <div className="flex flex-wrap gap-4 sm:gap-6 border-b border-slate-100 pb-2 mb-2">
              {(['domestic', 'international'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFlightCategory(cat)}
                  className={`text-xs sm:text-sm font-extrabold pb-2 transition-all relative cursor-pointer outline-none uppercase tracking-wider ${
                    flightCategory === cat
                      ? 'text-[#FF5B00] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#FF5B00]'
                      : 'text-slate-400 hover:text-[#19284D]'
                  }`}
                >
                  {cat === 'domestic' ? 'Domestic Flights' : 'International Flights'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pb-1">
              <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-none px-4 py-2">
                {(['one-way', 'round-trip'] as const).map((t) => (
                  <label key={t} className="flex items-center gap-2 text-xs font-extrabold text-[#19284D] cursor-pointer uppercase tracking-wider">
                    <input
                      type="radio"
                      name="flightTripType"
                      checked={flightType === t}
                      onChange={() => setFlightType(t)}
                      className="accent-[#FF5B00]"
                    />
                    {t === 'one-way' ? 'One Way' : 'Round Trip'}
                  </label>
                ))}
              </div>

              <select
                value={adults}
                onChange={(e) => setAdults(parseInt(e.target.value))}
                className="text-xs font-extrabold text-[#19284D] bg-slate-50 border border-slate-200 rounded-none px-4 py-2 focus:outline-none cursor-pointer"
              >
                {[1,2,3,4,5].map((n) => (
                  <option key={n} value={n}>{n} Passenger{n > 1 ? 's' : ''}</option>
                ))}
              </select>

              {flightCategory === 'international' && (
                <select
                  value={flightCabin}
                  onChange={(e) => setFlightCabin(e.target.value)}
                  className="text-xs font-extrabold text-[#19284D] bg-slate-50 border border-slate-200 rounded-none px-4 py-2 focus:outline-none cursor-pointer uppercase tracking-wider"
                >
                  <option value="economy">Economy Class</option>
                  <option value="premium">Premium Economy</option>
                  <option value="business">Business Class</option>
                  <option value="first">First Class</option>
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_1fr] gap-4 items-end">
              <div className="w-full min-w-0">
                <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block mb-1">Origin City</label>
                <input
                  type="text"
                  value={flightOrigin}
                  onChange={(e) => setFlightOrigin(e.target.value)}
                  placeholder="e.g. Kathmandu (KTM)"
                  required
                  className={INPUT_CLS}
                />
              </div>

              {/* Standalone Swap Button */}
              <div className="hidden sm:flex items-end justify-center pb-[1px]">
                <button
                  type="button"
                  onClick={() => { setFlightOrigin(flightDest); setFlightDest(flightOrigin); }}
                  className="flex w-[42px] h-[42px] rounded-lg bg-slate-50 text-[#19284D] hover:bg-[#FF5B00] hover:text-white border border-slate-200 items-center justify-center transition-all cursor-pointer shadow-sm shrink-0"
                  title="Swap Departure & Arrival"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </button>
              </div>

              <div className="w-full min-w-0">
                <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block mb-1">Destination City</label>
                <input
                  type="text"
                  value={flightDest}
                  onChange={(e) => setFlightDest(e.target.value)}
                  placeholder="e.g. Pokhara (PKR)"
                  required
                  className={INPUT_CLS}
                />
              </div>

              <div className="w-full min-w-0">
                <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block mb-1">Departure Date</label>
                <input
                  type="date"
                  suppressHydrationWarning
                  value={flightDepDate}
                  onChange={(e) => { setFlightDepDate(e.target.value); if (flightRetDate && flightRetDate < e.target.value) setFlightRetDate(e.target.value); }}
                  min={today}
                  required
                  className={INPUT_CLS}
                />
              </div>

              {flightType === 'round-trip' && (
                <div className="w-full min-w-0">
                  <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block mb-1">Return Date</label>
                  <input
                    type="date"
                    suppressHydrationWarning
                    value={flightRetDate}
                    onChange={(e) => setFlightRetDate(e.target.value)}
                    min={flightDepDate || today}
                    required
                    className={INPUT_CLS}
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold py-3.5 px-6 rounded-none transition-all shadow-md shadow-[#FF5B00]/20 text-sm uppercase tracking-wider cursor-pointer whitespace-nowrap"
              >
                SEARCH FLIGHTS
              </button>
            </div>
          </form>
        )}

        {/* === HOTELS === */}
        {activeTab === 'hotels' && (
          <form onSubmit={handleHotelsSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-end">
            <div className="space-y-1.5 text-left w-full min-w-0 sm:col-span-2 lg:col-span-1">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Destination / Hotel Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={hotelLoc}
                  onChange={(e) => setHotelLoc(e.target.value)}
                  placeholder="e.g. Pokhara Lakeside, Nagarkot"
                  required
                  className={INPUT_CLS + ' pl-10'}
                />
                <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11m0 0h4m-4 0H9m4 0V7m0 0h4m-4 0H9" />
                </svg>
              </div>
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Check-In</label>
              <input
                type="date"
                suppressHydrationWarning
                value={hotelCheckIn}
                onChange={(e) => { setHotelCheckIn(e.target.value); if (hotelCheckOut && hotelCheckOut <= e.target.value) setHotelCheckOut(''); }}
                min={today}
                required
                className={INPUT_CLS}
              />
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Check-Out</label>
              <input
                type="date"
                suppressHydrationWarning
                value={hotelCheckOut}
                onChange={(e) => setHotelCheckOut(e.target.value)}
                min={nextDay(hotelCheckIn)}
                required
                className={INPUT_CLS}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold py-3.5 px-6 rounded-none transition-all shadow-md shadow-[#FF5B00]/20 text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap uppercase tracking-wider"
            >
              <span>FIND HOTELS</span>
            </button>
          </form>
        )}

        {/* === BUSES === */}
        {activeTab === 'buses' && (
          <form onSubmit={handleBusesSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-end">
            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Departure City</label>
              <input
                type="text"
                value={busFrom}
                onChange={(e) => setBusFrom(e.target.value)}
                placeholder="e.g. Kathmandu"
                required
                className={INPUT_CLS}
              />
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Arrival City</label>
              <input
                type="text"
                value={busTo}
                onChange={(e) => setBusTo(e.target.value)}
                placeholder="e.g. Pokhara, Sauraha"
                required
                className={INPUT_CLS}
              />
            </div>

            <div className="space-y-1.5 text-left w-full min-w-0">
              <label className="text-xs font-extrabold text-[#19284D] uppercase tracking-wider block">Journey Date</label>
              <input
                type="date"
                suppressHydrationWarning
                value={busDepDate}
                onChange={(e) => setBusDepDate(e.target.value)}
                min={today}
                required
                className={INPUT_CLS}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold py-3.5 px-6 rounded-none transition-all shadow-md shadow-[#FF5B00]/20 text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap uppercase tracking-wider"
            >
              <span>FIND BUSES</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );

}
