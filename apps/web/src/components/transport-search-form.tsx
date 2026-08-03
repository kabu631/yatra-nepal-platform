'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

const BUS_CITIES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Lumbini', 'Bhairahawa', 'Biratnagar', 'Birgunj', 'Butwal', 'Janakpur', 'Dharan'];
const FLIGHT_CITIES = [
  { code: 'KTM', name: 'Kathmandu' },
  { code: 'PKR', name: 'Pokhara' },
  { code: 'BWA', name: 'Bhairahawa' },
  { code: 'BHR', name: 'Bharatpur' },
  { code: 'LUA', name: 'Lukla' },
  { code: 'JMO', name: 'Jomsom' },
  { code: 'DOH', name: 'Doha' },
  { code: 'DXB', name: 'Dubai' },
];

interface Props {
  mode: 'bus' | 'flight';
  defaultFrom?: string;
  defaultTo?: string;
  defaultDate?: string;
}

export default function TransportSearchForm({ mode, defaultFrom, defaultTo, defaultDate }: Props) {
  const router = useRouter();
  const [from, setFrom] = useState(defaultFrom ?? '');
  const [to,   setTo]   = useState(defaultTo ?? '');
  const [date, setDate] = useState(defaultDate ?? '');

  const cities = mode === 'flight' ? FLIGHT_CITIES.map((c) => c.name) : BUS_CITIES;
  const basePath = mode === 'flight' ? '/flights' : '/buses';

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to)   params.set('to', to);
    if (date) params.set('date', date);
    router.push(`${basePath}?${params.toString()}`);
  }

  const today = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
      {/* From */}
      <div className="flex-1 min-w-0">
        <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">From</label>
        <div className="relative">
          <input
            list={`${mode}-from-cities`}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder={mode === 'flight' ? 'Departure city / code' : 'Departure city'}
            className="w-full px-4 py-3 text-sm font-medium text-gray-800 placeholder-gray-400 border-2 border-gray-200 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white transition-colors"
          />
          <datalist id={`${mode}-from-cities`}>
            {cities.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
      </div>

      {/* Swap button */}
      <button
        type="button"
        onClick={swap}
        className="self-end sm:mb-0.5 w-10 h-10 rounded-none border-2 border-gray-200 bg-white hover:border-[#FF5B00] hover:text-[#FF5B00] flex items-center justify-center text-gray-500 font-bold text-lg transition-colors shrink-0"
        title="Swap"
      >
        ⇄
      </button>

      {/* To */}
      <div className="flex-1 min-w-0">
        <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">To</label>
        <input
          list={`${mode}-to-cities`}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          placeholder={mode === 'flight' ? 'Arrival city / code' : 'Arrival city'}
          className="w-full px-4 py-3 text-sm font-medium text-gray-800 placeholder-gray-400 border-2 border-gray-200 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white transition-colors"
        />
        <datalist id={`${mode}-to-cities`}>
          {cities.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>

      {/* Date */}
      <div className="sm:w-44 shrink-0">
        <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5">
          {mode === 'bus' ? 'Travel date' : 'Departure date'}
        </label>
        <input
          type="date"
          suppressHydrationWarning
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={today}
          className="w-full px-4 py-3 text-sm font-medium text-gray-800 border-2 border-gray-200 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white transition-colors"
        />
      </div>

      <button
        type="submit"
        className="shrink-0 bg-[#FF5B00] hover:bg-[#e05000] text-white font-bold px-8 py-3 rounded-none transition-colors text-sm sm:self-end"
      >
        Search {mode === 'flight' ? 'Flights' : 'Buses'}
      </button>
    </form>
  );
}