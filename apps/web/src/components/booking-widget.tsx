'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useNationality } from '@/context/nationality';
import { formatPrice } from '@/lib/format';

interface Props {
  slug: string;
  category: string;
  priceAmount: number;               // NPR paisa
  priceCurrency: string;
  foreignPriceAmount: number | null; // USD cents; null = not configured
  priceUnit: string;
}

const today = () => new Date().toISOString().split('T')[0];
function addDays(date: string, n: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

const FIELD_CLS =
  'w-full px-3 py-2.5 border border-gray-200 rounded-none text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#FF5B00] bg-gray-50 focus:bg-white transition-colors';

export default function BookingWidget({
  slug, category,
  priceAmount, priceCurrency,
  foreignPriceAmount, priceUnit,
}: Props) {
  const router = useRouter();
  const { visitorType, countryName, reset } = useNationality();

  const [t, setT] = useState('');
  useEffect(() => {
    setT(today());
  }, []);

  // Hotel
  const [checkIn,  setCheckIn]  = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guests,   setGuests]   = useState(2);
  // Tour / Trekking / Expedition / Adventure / Spiritual / Bus
  const [startDate,  setStartDate]  = useState('');
  const [travelers,  setTravelers]  = useState(2);
  // Bus
  const [busDate, setBusDate] = useState('');
  const [seats,   setSeats]   = useState(1);
  // Flight
  const [flightDate, setFlightDate] = useState('');
  const [passengers, setPassengers] = useState(1);

  const isHotel   = category === 'HOTEL';
  const isBus     = category === 'BUS';
  const isFlight  = category === 'FLIGHT';
  const isTour    = !isHotel && !isBus && !isFlight;

  const isInternational = visitorType === 'international';
  const hasInternationalPrice = foreignPriceAmount !== null || priceCurrency === 'USD';
  const displayPrice = isInternational && foreignPriceAmount !== null
    ? foreignPriceAmount
    : priceAmount;
  const displayCurrency = isInternational && foreignPriceAmount !== null
    ? 'USD'
    : priceCurrency;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams({ slug });
    if (isInternational) p.set('nat', 'international');

    if (isHotel) {
      if (checkIn)  p.set('checkin',  checkIn);
      if (checkOut) p.set('checkout', checkOut);
      p.set('guests', String(guests));
    } else if (isBus) {
      if (busDate) p.set('date', busDate);
      p.set('seats', String(seats));
    } else if (isFlight) {
      if (flightDate) p.set('date', flightDate);
      p.set('passengers', String(passengers));
    } else {
      if (startDate) p.set('date', startDate);
      p.set('travelers', String(travelers));
    }

    router.push(`/bookings/new?${p}`);
  }

  function Stepper({ value, min, max, onChange, label }: {
    value: number; min: number; max: number;
    onChange: (n: number) => void; label: string;
  }) {
    return (
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => onChange(Math.max(min, value - 1))}
            className="w-9 h-9 rounded-none border border-gray-200 text-gray-600 hover:border-[#FF5B00] hover:text-[#FF5B00] font-bold text-lg transition-colors flex items-center justify-center">
            −
          </button>
          <span className="flex-1 text-center font-semibold text-gray-900">{value}</span>
          <button type="button" onClick={() => onChange(Math.min(max, value + 1))}
            className="w-9 h-9 rounded-none border border-gray-200 text-gray-600 hover:border-[#FF5B00] hover:text-[#FF5B00] font-bold text-lg transition-colors flex items-center justify-center">
            +
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* ── Current visitor type strip ── */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-lg">{visitorType === 'nepali' ? '🇳🇵' : '🌍'}</span>
          <div>
            <p className="text-xs font-bold text-gray-700">
              {visitorType === 'nepali'
                ? 'Nepali National'
                : countryName ? countryName : 'International Visitor'}
            </p>
            <p className="text-[10px] text-gray-400">
              {visitorType === 'nepali' ? 'Prices in NPR' : 'Prices in USD · includes permits'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="text-xs text-[#FF5B00] hover:underline font-semibold"
        >
          Change
        </button>
      </div>

      {/* ── Price ── */}
      <div className="pb-4 border-b border-gray-100">
        <p className="text-xs text-gray-400 uppercase font-semibold tracking-wider mb-1">Starting from</p>

        <p className="text-3xl font-extrabold text-gray-900">
          {formatPrice(displayPrice, displayCurrency)}
        </p>
        {priceUnit && <p className="text-xs text-gray-400 mt-0.5">{priceUnit}</p>}
        {isInternational && !hasInternationalPrice && (
          <p className="text-[11px] text-amber-600 font-medium mt-1">
            International pricing is not configured for this product. Please contact support.
          </p>
        )}
      </div>

      {/* ── Policy notice for international visitors ── */}
      {isInternational && (
        <div className="bg-amber-50 border border-amber-200 rounded-none p-3 text-xs text-amber-800 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5"><span>⚠️ï¸</span> For International Visitors</p>
          <p className="leading-relaxed">
            As per Nepal's Government Security &amp; Tourism Policy, foreign nationals require a valid{' '}
            <strong>Travel Permit</strong> and <strong>Tourist Visa</strong> for most activities.
            Prices are in <strong>USD</strong> as mandated for foreign visitors.
            Travel insurance covering emergency evacuation is strongly recommended.
          </p>
          <p className="text-amber-600 font-semibold">
            Please verify your permits and documents before booking.
          </p>
        </div>
      )}

      {/* ── Hotel inputs ── */}
      {isHotel && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Check-in</label>
              <input type="date" suppressHydrationWarning value={checkIn}
                onChange={(e) => { setCheckIn(e.target.value); if (checkOut && checkOut <= e.target.value) setCheckOut(''); }}
                min={t} className={FIELD_CLS} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Check-out</label>
              <input type="date" suppressHydrationWarning value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                min={checkIn ? addDays(checkIn, 1) : addDays(t, 1)}
                className={FIELD_CLS} />
            </div>
          </div>
          <Stepper value={guests} min={1} max={20} onChange={setGuests}
            label={`Guests — ${guests} ${guests === 1 ? 'guest' : 'guests'}`} />
        </>
      )}

      {/* ── Tour / Trek / Expedition inputs ── */}
      {isTour && (
        <>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Preferred Start Date</label>
            <input type="date" suppressHydrationWarning value={startDate} onChange={(e) => setStartDate(e.target.value)}
              min={t} className={FIELD_CLS} />
            <p className="text-[11px] text-gray-400 mt-1">Leave blank if your dates are flexible</p>
          </div>
          <Stepper value={travelers} min={1} max={20} onChange={setTravelers}
            label={`Travelers — ${travelers} ${travelers === 1 ? 'traveler' : 'travelers'}`} />
        </>
      )}

      {/* ── Bus inputs ── */}
      {isBus && (
        <>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Travel Date</label>
            <input type="date" suppressHydrationWarning value={busDate} onChange={(e) => setBusDate(e.target.value)}
              min={t} className={FIELD_CLS} />
          </div>
          <Stepper value={seats} min={1} max={10} onChange={setSeats}
            label={`Seats — ${seats} ${seats === 1 ? 'seat' : 'seats'}`} />
        </>
      )}

      {/* ── Flight inputs ── */}
      {isFlight && (
        <>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Departure Date</label>
            <input type="date" suppressHydrationWarning value={flightDate} onChange={(e) => setFlightDate(e.target.value)}
              min={t} className={FIELD_CLS} />
          </div>
          <Stepper value={passengers} min={1} max={9} onChange={setPassengers}
            label={`Passengers — ${passengers} ${passengers === 1 ? 'passenger' : 'passengers'}`} />
        </>
      )}

      {/* CTA */}
      <button type="submit"
        disabled={isInternational && !hasInternationalPrice}
        className="w-full bg-[#FF5B00] hover:bg-[#e05000] active:bg-[#c44600] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-none transition-colors shadow-sm text-sm">
        Check Availability
      </button>

      {/* Trust signals */}
      <ul className="space-y-1.5 pt-1">
        {[
          'Price confirmed before payment',
          'Payment verified by the selected gateway',
          'Supplier confirmation shown in your bookings',
        ].map((text) => (
          <li key={text} className="flex items-center gap-2 text-xs text-gray-500">
            <span className="text-green-500 font-bold">✓</span>
            {text}
          </li>
        ))}
      </ul>
    </form>
  );
}