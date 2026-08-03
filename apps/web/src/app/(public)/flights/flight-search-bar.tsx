'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

type FlightType = 'domestic' | 'international';

const DOMESTIC_CITIES = ['Kathmandu', 'Pokhara', 'Bhairahawa', 'Bharatpur', 'Lukla', 'Jomsom', 'Biratnagar', 'Nepalgunj', 'Dhangadhi'];
const INTL_CITIES     = ['Kathmandu', 'Doha', 'Dubai', 'Delhi', 'Mumbai', 'Bangkok', 'Singapore', 'Kuala Lumpur', 'London', 'Hong Kong', 'Guangzhou'];

interface Props {
  defaultFrom?: string;
  defaultTo?: string;
  defaultDate?: string;
  defaultType?: FlightType;
}

export default function FlightSearchBar({ defaultFrom, defaultTo, defaultDate, defaultType = 'domestic' }: Props) {
  const router  = useRouter();
  const [type,  setType]  = useState<FlightType>(defaultType);
  const [from,  setFrom]  = useState(defaultFrom ?? '');
  const [to,    setTo]    = useState(defaultTo ?? '');
  const [date,  setDate]  = useState(defaultDate ?? '');
  const [trip,       setTrip]      = useState<'one-way' | 'round-trip'>('one-way');
  const [returnDate, setReturnDate] = useState('');
  const [cabin,      setCabin]      = useState('economy');
  const [pax,        setPax]        = useState(1);

  const today = new Date().toISOString().split('T')[0];
  const cities = type === 'domestic' ? DOMESTIC_CITIES : INTL_CITIES;

  function swap() { setFrom(to); setTo(from); }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (from)  p.set('from',  from);
    if (to)    p.set('to',    to);
    if (date)  p.set('date',  date);
    p.set('type', type);
    p.set('trip', trip);
    if (trip === 'round-trip' && returnDate) p.set('return', returnDate);
    if (cabin !== 'economy') p.set('cabin', cabin);
    if (pax > 1) p.set('passengers', String(pax));
    router.push(`/flights?${p.toString()}`);
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-none shadow-xl overflow-hidden">
      {/* Domestic / International toggle */}
      <div className="flex border-b border-gray-100">
        {(['domestic', 'international'] as FlightType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setType(t); setFrom(''); setTo(''); }}
            className={`flex-1 py-3.5 text-sm font-bold capitalize transition-colors ${
              type === t
                ? 'bg-sky-600 text-white'
                : 'bg-white text-gray-500 hover:bg-gray-50'
            }`}
          >
            {t === 'domestic' ? '🇳🇵 Domestic' : '🌍 International'}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-4">
        {/* Trip type + cabin + passengers */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-3 bg-gray-50 rounded-none px-4 py-2">
            {(['one-way', 'round-trip'] as const).map((t) => (
              <label key={t} className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                <input type="radio" name="tripType" checked={trip === t} onChange={() => setTrip(t)} className="accent-sky-600" />
                {t === 'one-way' ? 'One-way' : 'Round-trip'}
              </label>
            ))}
          </div>
          <select value={pax} onChange={(e) => setPax(parseInt(e.target.value))}
            className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-100 rounded-none px-3 py-2.5 focus:outline-none cursor-pointer">
            {[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n} Passenger{n>1?'s':''}</option>)}
          </select>
          {type === 'international' && (
            <select value={cabin} onChange={(e) => setCabin(e.target.value)}
              className="text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-100 rounded-none px-3 py-2.5 focus:outline-none cursor-pointer">
              <option value="economy">Economy</option>
              <option value="premium">Premium Economy</option>
              <option value="business">Business</option>
              <option value="first">First Class</option>
            </select>
          )}
        </div>

        {/* From / Swap / To / Date / Search */}
        <div className="flex flex-wrap xl:flex-nowrap gap-3 items-end">
          <div className="flex-1 min-w-[130px]">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">From</label>
            <div className="relative">
              <input
                list="flight-from-cities"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder={type === 'domestic' ? 'e.g. Kathmandu' : 'e.g. Kathmandu'}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-none text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-sky-500 transition-colors pr-9"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 text-sm">📍</span>
              <datalist id="flight-from-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          </div>

          <button
            type="button" onClick={swap}
            className="self-end mb-0.5 w-10 h-10 rounded-none border-2 border-gray-200 bg-white hover:border-sky-400 hover:text-sky-600 flex items-center justify-center text-gray-500 text-lg font-bold transition-colors shrink-0"
          >⇄</button>

          <div className="flex-1 min-w-[130px]">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">To</label>
            <div className="relative">
              <input
                list="flight-to-cities"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder={type === 'domestic' ? 'e.g. Pokhara' : 'e.g. Doha'}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-none text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-sky-500 transition-colors pr-9"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 text-sm">📍</span>
              <datalist id="flight-to-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          </div>

          <div className="w-44 shrink-0">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Departure</label>
            <input type="date" suppressHydrationWarning value={date} min={today} onChange={(e) => { setDate(e.target.value); if (returnDate && e.target.value > returnDate) setReturnDate(''); }}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-none text-sm font-semibold text-gray-800 focus:outline-none focus:border-sky-500 transition-colors" />
          </div>

          {trip === 'round-trip' && (
            <div className="w-44 shrink-0">
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Return</label>
              <input type="date" suppressHydrationWarning value={returnDate} min={date || today} onChange={(e) => setReturnDate(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-none text-sm font-semibold text-gray-800 focus:outline-none focus:border-sky-500 transition-colors" />
            </div>
          )}

          <button
            type="submit"
            className="shrink-0 bg-sky-600 hover:bg-sky-700 text-white font-bold px-8 py-3 rounded-none transition-colors text-sm shadow-sm whitespace-nowrap self-end"
          >
            Search Flights
          </button>
        </div>
      </div>
    </form>
  );
}
