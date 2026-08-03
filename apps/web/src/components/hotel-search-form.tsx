'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

const POPULAR = ['Pokhara', 'Kathmandu', 'Chitwan', 'Lumbini', 'Nagarkot', 'Bandipur', 'Mustang'];

const INPUT = 'w-full px-4 py-3 text-sm font-medium text-gray-800 placeholder-gray-400 border-2 border-gray-200 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white transition-colors';
const LABEL = 'block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-1.5';

interface Props {
  defaultLocation?: string;
  defaultCheckin?: string;
  defaultCheckout?: string;
  defaultGuests?: string;
}

export default function HotelSearchForm({ defaultLocation, defaultCheckin, defaultCheckout, defaultGuests }: Props) {
  const router = useRouter();
  const [location, setLocation] = useState(defaultLocation ?? '');
  const [checkin,  setCheckin]  = useState(defaultCheckin ?? '');
  const [checkout, setCheckout] = useState(defaultCheckout ?? '');
  const [guests,   setGuests]   = useState(defaultGuests ?? '2');

  const today    = new Date().toISOString().split('T')[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (checkin)  params.set('checkin',  checkin);
    if (checkout) params.set('checkout', checkout);
    if (guests)   params.set('guests',   guests);
    router.push(`/hotels?${params.toString()}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">

      {/* Destination */}
      <div className="flex-1 min-w-0">
        <label className={LABEL}>Destination</label>
        <input
          list="hotel-cities"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="City or hotel name"
          className={INPUT}
        />
        <datalist id="hotel-cities">
          {POPULAR.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>

      {/* Check-in */}
      <div className="sm:w-40 shrink-0">
        <label className={LABEL}>Check-in</label>
        <input
          type="date"
          suppressHydrationWarning
          value={checkin}
          onChange={(e) => setCheckin(e.target.value)}
          min={today}
          className={INPUT}
        />
      </div>

      {/* Check-out */}
      <div className="sm:w-40 shrink-0">
        <label className={LABEL}>Check-out</label>
        <input
          type="date"
          suppressHydrationWarning
          value={checkout}
          onChange={(e) => setCheckout(e.target.value)}
          min={checkin || tomorrow}
          className={INPUT}
        />
      </div>

      {/* Guests */}
      <div className="sm:w-28 shrink-0">
        <label className={LABEL}>Guests</label>
        <select
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          className={INPUT + ' cursor-pointer'}
        >
          {[1,2,3,4,5,6].map((n) => (
            <option key={n} value={n}>{n} guest{n > 1 ? 's' : ''}</option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="shrink-0 bg-[#FF5B00] hover:bg-[#e05000] text-white font-bold px-8 py-3 rounded-none transition-colors text-sm sm:self-end"
      >
        Search Hotels
      </button>
    </form>
  );
}
