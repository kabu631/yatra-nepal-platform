'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Tab = 'tours' | 'flights' | 'hotels' | 'buses';

interface Props {
  initialTab?: string;
  onTabChange?: (tab: Tab) => void;
}

const INPUT_CLS =
  'w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-semibold text-gray-800 placeholder-gray-400 shadow-sm';
const SOFT_INPUT_CLS =
  'w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-gray-800';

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

  const today = new Date().toISOString().split('T')[0];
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
    <div id="search-widget" className="w-full mt-6">
      {/* ── Tabs Bar ── */}
      <div className="flex gap-1 sm:gap-2 mb-0 overflow-x-auto pb-1 scrollbar-none justify-start sm:justify-center">
        {(
          [
            { id: 'tours',   label: 'Tours & Treks', icon: '🗺️' },
            { id: 'flights', label: 'Flights',        icon: '✈️' },
            { id: 'hotels',  label: 'Hotels',         icon: '🏨' },
            { id: 'buses',   label: 'Buses',          icon: '🚌' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => switchTab(tab.id)}
            className={`flex items-center gap-2 px-5 py-3 rounded-t-2xl font-bold text-sm transition-all whitespace-nowrap outline-none ${
              activeTab === tab.id
                ? 'bg-white text-gray-900 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]'
                : 'bg-black/40 hover:bg-black/60 text-white/90'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── Form Card ── */}
      <div className="bg-white text-gray-800 p-5 sm:p-7 rounded-b-3xl rounded-tr-3xl shadow-2xl border border-gray-100/50">

        {/* === TOURS === */}
        {activeTab === 'tours' && (
          <form onSubmit={handleToursSubmit} className="flex flex-wrap lg:flex-nowrap gap-3 items-end">
            <div className="flex-1 min-w-[160px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Where to?</label>
              <input type="text" value={tourLoc} onChange={(e) => setTourLoc(e.target.value)}
                placeholder="e.g. Pokhara, Everest" className={SOFT_INPUT_CLS} />
            </div>
            <div className="flex-1 min-w-[160px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Category</label>
              <select value={tourCat} onChange={(e) => setTourCat(e.target.value)} className={SOFT_INPUT_CLS + ' cursor-pointer'}>
                <option value="">All Categories</option>
                <option value="TREKKING">Trekking</option>
                <option value="EXPEDITION">Expeditions</option>
                <option value="ADVENTURE">Adventure</option>
                <option value="TOUR_PACKAGE">Tour Packages</option>
                <option value="SPIRITUAL_CULTURAL">Spiritual & Cultural</option>
                <option value="TOUR_TRAVEL">Tours & Travel</option>
              </select>
            </div>
            <div className="flex-1 min-w-[160px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Budget</label>
              <select value={tourBudget} onChange={(e) => setTourBudget(e.target.value)} className={SOFT_INPUT_CLS + ' cursor-pointer'}>
                <option value="">Any Budget</option>
                <option value="0-5000">Under NPR 5,000</option>
                <option value="5000-20000">NPR 5,000 – 20,000</option>
                <option value="20000-50000">NPR 20,000 – 50,000</option>
                <option value="50000-150000">NPR 50,000 – 1.5L</option>
                <option value="150000-9999999">Over NPR 1.5L</option>
              </select>
            </div>
            <button type="submit"
              className="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-lg text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <span>🔍</span><span>Find Experiences</span>
            </button>
          </form>
        )}

        {/* === FLIGHTS === */}
        {activeTab === 'flights' && (
          <form onSubmit={handleFlightsSubmit} className="space-y-4 text-left">
            {/* Domestic / International tabs */}
            <div className="flex gap-6 border-b border-gray-150 pb-0.5 mb-3">
              {(['domestic', 'international'] as const).map((cat) => (
                <button key={cat} type="button" onClick={() => setFlightCategory(cat)}
                  className={`text-sm font-extrabold pb-2.5 transition-all relative cursor-pointer outline-none capitalize ${
                    flightCategory === cat
                      ? 'text-red-600 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-red-600'
                      : 'text-gray-600 hover:text-gray-800'
                  }`}>
                  {cat === 'domestic' ? 'Domestic Flights' : 'International Flights'}
                </button>
              ))}
            </div>

            {/* Options row */}
            <div className="flex flex-wrap items-center gap-3 pb-1">
              <div className="flex items-center gap-4 bg-gray-50 border border-gray-100 rounded-full px-4 py-2">
                {(['one-way', 'round-trip'] as const).map((t) => (
                  <label key={t} className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                    <input type="radio" name="flightTripType" checked={flightType === t}
                      onChange={() => setFlightType(t)} className="accent-red-600" />
                    {t === 'one-way' ? 'One Way' : 'Two Way'}
                  </label>
                ))}
              </div>
              <select value={adults} onChange={(e) => setAdults(parseInt(e.target.value))}
                className="text-xs font-bold text-gray-700 bg-gray-50 border border-gray-100 rounded-xl px-3.5 py-2.5 focus:outline-none cursor-pointer">
                {[1,2,3,4,5].map((n) => (
                  <option key={n} value={n}>{n === 1 ? '👤' : '👥'} {n} Passenger{n > 1 ? 's' : ''}</option>
                ))}
              </select>
              {flightCategory === 'international' && (
                <select value={flightCabin} onChange={(e) => setFlightCabin(e.target.value)}
                  className="text-xs font-bold text-gray-700 bg-gray-50 border border-gray-100 rounded-xl px-3.5 py-2.5 focus:outline-none cursor-pointer">
                  <option value="economy">Economy</option>
                  <option value="premium">Premium</option>
                  <option value="business">Business</option>
                  <option value="first">First Class</option>
                </select>
              )}
            </div>

            {/* ── Inputs row — flex so nothing wraps on wide screens ── */}
            <div className="flex flex-wrap xl:flex-nowrap gap-3 items-end">
              {/* From */}
              <div className="flex-1 min-w-[130px] relative">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">From</label>
                <div className="relative">
                  <input type="text" value={flightOrigin}
                    onChange={(e) => setFlightOrigin(e.target.value)}
                    placeholder="eg: KATHMANDU" required
                    className={INPUT_CLS + ' pr-9'} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">📍</span>
                </div>
              </div>

              {/* Swap */}
              <div className="flex-shrink-0 flex items-end pb-0.5">
                <button type="button"
                  onClick={() => { setFlightOrigin(flightDest); setFlightDest(flightOrigin); }}
                  className="w-9 h-9 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-all shadow-md active:scale-95 cursor-pointer text-lg font-bold"
                  title="Swap locations">⇄</button>
              </div>

              {/* To */}
              <div className="flex-1 min-w-[130px] relative">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">To</label>
                <div className="relative">
                  <input type="text" value={flightDest}
                    onChange={(e) => setFlightDest(e.target.value)}
                    placeholder="eg: POKHARA" required
                    className={INPUT_CLS + ' pr-9'} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">📍</span>
                </div>
              </div>

              {/* Departure date */}
              <div className="w-40 flex-shrink-0">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Departure</label>
                <input type="date" value={flightDepDate}
                  onChange={(e) => { setFlightDepDate(e.target.value); if (flightRetDate && flightRetDate < e.target.value) setFlightRetDate(e.target.value); }}
                  min={today} required className={INPUT_CLS} />
              </div>

              {/* Return date — only for round-trip */}
              {flightType === 'round-trip' && (
                <div className="w-40 flex-shrink-0">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Return</label>
                  <input type="date" value={flightRetDate}
                    onChange={(e) => setFlightRetDate(e.target.value)}
                    min={flightDepDate || today} required className={INPUT_CLS} />
                </div>
              )}

              {/* Search */}
              <div className="flex-shrink-0 w-full xl:w-auto">
                <button type="submit"
                  className="w-full xl:w-auto bg-red-600 hover:bg-red-700 text-white font-extrabold py-3.5 px-6 rounded-xl transition-all shadow-md text-sm uppercase tracking-wider cursor-pointer whitespace-nowrap">
                  SEARCH
                </button>
              </div>
            </div>
          </form>
        )}

        {/* === HOTELS === */}
        {activeTab === 'hotels' && (
          <form onSubmit={handleHotelsSubmit} className="flex flex-wrap lg:flex-nowrap gap-3 items-end">
            <div className="flex-1 min-w-[180px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Where to stay?</label>
              <input type="text" value={hotelLoc} onChange={(e) => setHotelLoc(e.target.value)}
                placeholder="e.g. Kathmandu, Pokhara" required className={SOFT_INPUT_CLS} />
            </div>
            <div className="w-44 flex-shrink-0 space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Check-In</label>
              <input type="date" value={hotelCheckIn}
                onChange={(e) => { setHotelCheckIn(e.target.value); if (hotelCheckOut && hotelCheckOut <= e.target.value) setHotelCheckOut(''); }}
                min={today} required className={SOFT_INPUT_CLS} />
            </div>
            <div className="w-44 flex-shrink-0 space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Check-Out</label>
              <input type="date" value={hotelCheckOut}
                onChange={(e) => setHotelCheckOut(e.target.value)}
                min={nextDay(hotelCheckIn)} required className={SOFT_INPUT_CLS} />
            </div>
            <button type="submit"
              className="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-lg text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <span>🏨</span><span>Search Hotels</span>
            </button>
          </form>
        )}

        {/* === BUSES === */}
        {activeTab === 'buses' && (
          <form onSubmit={handleBusesSubmit} className="flex flex-wrap lg:flex-nowrap gap-3 items-end">
            <div className="flex-1 min-w-[160px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">From</label>
              <input type="text" value={busFrom} onChange={(e) => setBusFrom(e.target.value)}
                placeholder="e.g. Kathmandu" required className={SOFT_INPUT_CLS} />
            </div>
            <div className="flex-1 min-w-[160px] space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">To</label>
              <input type="text" value={busTo} onChange={(e) => setBusTo(e.target.value)}
                placeholder="e.g. Pokhara, Chitwan" required className={SOFT_INPUT_CLS} />
            </div>
            <div className="w-44 flex-shrink-0 space-y-1.5 text-left">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Travel Date</label>
              <input type="date" value={busDepDate} onChange={(e) => setBusDepDate(e.target.value)}
                min={today} required className={SOFT_INPUT_CLS} />
            </div>
            <button type="submit"
              className="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-lg text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap">
              <span>🚌</span><span>Find Buses</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
