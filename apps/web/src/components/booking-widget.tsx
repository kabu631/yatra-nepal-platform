'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useNationality } from '@/context/nationality';
import type { DepartureSummary } from '@/lib/api';
import { availableSlots, formatShortDate } from '@/lib/format';
import Price from './ui/price';
import FieldError from './ui/field-error';
import { addDays, dateError, dateOrderError, todayLocal } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

/** Longest stay that can be booked in one go. */
const MAX_NIGHTS = 30;

interface Props {
  slug: string;
  title: string;
  category: string;
  priceAmount: number;               // NPR paisa
  priceCurrency: string;
  foreignPriceAmount: number | null; // USD cents; null = not configured
  unit: string;
  departures: DepartureSummary[];    // upcoming only
  maxGroupSize: number;
}

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex items-center border border-sand-300 bg-white">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="h-12 w-12 text-lg font-bold text-navy-800 transition-colors hover:bg-sand-100 disabled:opacity-30" aria-label={`Fewer ${label.toLowerCase()}`}>
          −
        </button>
        <span className="flex-1 text-center text-sm font-extrabold text-navy-800" aria-live="polite">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="h-12 w-12 text-lg font-bold text-navy-800 transition-colors hover:bg-sand-100 disabled:opacity-30" aria-label={`More ${label.toLowerCase()}`}>
          +
        </button>
      </div>
    </div>
  );
}

export default function BookingWidget({ slug, title, category, priceAmount, priceCurrency, foreignPriceAmount, unit, departures, maxGroupSize }: Props) {
  const router = useRouter();
  const { hydrated, visitorType, countryName, setNationality, openChooser, reset } = useNationality();

  const isHotel = category === 'HOTEL';
  const travellerLabel = isHotel ? 'Guests' : category === 'FLIGHT' ? 'Passengers' : category === 'BUS' ? 'Seats' : 'Travellers';

  const bookable = departures.filter((d) => availableSlots(d.totalSlots, d.bookedSlots) > 0);
  const [departureId, setDepartureId] = useState(bookable[0]?.id ?? '');
  const [travellers, setTravellers] = useState(isHotel ? 2 : 1);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [today, setToday] = useState('');
  const { errors, check, clear, invalid, formRef } = useValidation<'checkIn' | 'checkOut'>();
  useEffect(() => {
    setToday(todayLocal());
    // Carry over dates and guests chosen on the hotel search page (?checkin=&checkout=&guests=).
    const q = new URLSearchParams(window.location.search);
    const isoDate = /^\d{4}-\d{2}-\d{2}$/;
    if (isoDate.test(q.get('checkin') ?? '')) setCheckIn(q.get('checkin')!);
    if (isoDate.test(q.get('checkout') ?? '')) setCheckOut(q.get('checkout')!);
    const guests = parseInt(q.get('guests') ?? '', 10);
    if (guests > 0 && guests <= 20) setTravellers(guests);
  }, []);

  const selected = departures.find((d) => d.id === departureId);
  const spaces = selected ? availableSlots(selected.totalSlots, selected.bookedSlots) : maxGroupSize;
  const maxTravellers = Math.max(1, Math.min(isHotel ? 20 : 50, spaces));

  const international = visitorType === 'international';
  const noVisitorPrice = international && foreignPriceAmount === null && priceCurrency !== 'USD';

  function submit(e: FormEvent) {
    e.preventDefault();
    if (visitorType === null) {
      openChooser(1);
      return;
    }
    if (isHotel) {
      const future = { required: true, min: today, minMessage: 'Choose today or a later date.' };
      const valid = check({
        checkIn: dateError(checkIn, 'a check-in date', future),
        checkOut:
          dateError(checkOut, 'a check-out date', future) ??
          dateOrderError(checkIn, checkOut, { strict: true, message: 'Check-out must be after check-in.' }) ??
          (checkIn && checkOut > addDays(checkIn, MAX_NIGHTS) ? `Stays can be up to ${MAX_NIGHTS} nights.` : undefined),
      });
      if (!valid) return;
    }
    const p = new URLSearchParams({ slug, travelers: String(travellers) });
    if (international) p.set('nat', 'international');
    if (isHotel) {
      if (checkIn) p.set('checkin', checkIn);
      if (checkOut) p.set('checkout', checkOut);
    } else if (departureId) {
      p.set('departure', departureId);
    }
    router.push(`/bookings/new?${p.toString()}`);
  }

  const dayAfter = (d: string) => (d || today ? addDays(d || today, 1) : undefined);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="border border-sand-200 bg-white shadow-card" aria-label={`Book ${title}`}>
      <div className="border-b border-sand-100 p-6">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-navy-800/45">From</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight text-navy-800">
          <Price local={priceAmount} localCurrency={priceCurrency} foreign={foreignPriceAmount} />
        </p>
        <p className="text-xs text-navy-800/50">{unit}</p>
      </div>

      {/* Pricing mode — prices differ for Nepali nationals and visitors */}
      <div className="border-b border-sand-100 bg-sand-50 px-6 py-4">
        {!hydrated ? (
          <span className="block h-9 skeleton" aria-hidden="true" />
        ) : visitorType === null ? (
          <div>
            <p className="text-xs font-bold text-navy-800">Which prices apply to you?</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setNationality('nepali')} className="border border-sand-300 bg-white px-3 py-2 text-xs font-bold text-navy-800 hover:border-brand-500">
                Nepali · NPR
              </button>
              <button type="button" onClick={() => openChooser(2)} className="border border-navy-800 bg-navy-800 px-3 py-2 text-xs font-bold text-white hover:bg-navy-950">
                Visitor · USD
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-navy-800/70">
              {international ? `Visitor prices in USD${countryName ? ` · ${countryName}` : ''}` : 'Nepali prices in NPR'}
            </span>
            <button type="button" onClick={reset} className="font-extrabold text-brand-600 hover:underline">
              Change
            </button>
          </div>
        )}
      </div>

      <div className="space-y-5 p-6">
        {isHotel ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block">
                <span className="field-label">Check-in</span>
                <input
                  id="book-checkin"
                  type="date"
                  required
                  suppressHydrationWarning
                  min={today}
                  value={checkIn}
                  onChange={(e) => {
                    setCheckIn(e.target.value);
                    if (checkOut && checkOut <= e.target.value) setCheckOut('');
                    clear('checkIn', 'checkOut');
                  }}
                  className="field !px-3"
                  {...invalid('checkIn', 'book-checkin')}
                />
              </label>
              <FieldError id="book-checkin" message={errors.checkIn} />
            </div>
            <div>
              <label className="block">
                <span className="field-label">Check-out</span>
                <input
                  id="book-checkout"
                  type="date"
                  required
                  suppressHydrationWarning
                  min={dayAfter(checkIn)}
                  max={checkIn ? addDays(checkIn, MAX_NIGHTS) : undefined}
                  value={checkOut}
                  onChange={(e) => {
                    setCheckOut(e.target.value);
                    clear('checkIn', 'checkOut');
                  }}
                  className="field !px-3"
                  {...invalid('checkOut', 'book-checkout')}
                />
              </label>
              <FieldError id="book-checkout" message={errors.checkOut} />
            </div>
          </div>
        ) : departures.length > 0 ? (
          <fieldset>
            <legend className="field-label">Choose a date</legend>
            <div className="grid grid-cols-2 gap-2">
              {departures.slice(0, 6).map((dep) => {
                const left = availableSlots(dep.totalSlots, dep.bookedSlots);
                const active = dep.id === departureId;
                return (
                  <button
                    key={dep.id}
                    type="button"
                    disabled={left === 0}
                    onClick={() => setDepartureId(dep.id)}
                    aria-pressed={active}
                    className={`border px-3 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      active ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-sand-300 hover:border-navy-800'
                    }`}
                  >
                    <span className="block text-sm font-extrabold text-navy-800">{formatShortDate(dep.startDate)}</span>
                    <span className={`block text-[11px] font-semibold ${left === 0 ? 'text-navy-800/50' : left <= 3 ? 'text-brand-600' : 'text-emerald-700'}`}>
                      {left === 0 ? 'Full' : left <= 3 ? `${left} left` : 'Available'}
                    </span>
                  </button>
                );
              })}
            </div>
            {departures.length > 6 && (
              <a href="#dates" className="mt-2 inline-block text-xs font-bold text-navy-800/60 hover:text-brand-600">
                See all {departures.length} dates ↓
              </a>
            )}
          </fieldset>
        ) : (
          <div className="border border-dashed border-sand-300 p-4 text-sm text-navy-800/70">
            No scheduled departures right now.{' '}
            <Link href={`/contact?subject=${encodeURIComponent(`Dates for ${title}`)}`} className="font-bold text-brand-600 hover:underline">
              Ask about private dates
            </Link>
          </div>
        )}

        <Stepper label={travellerLabel} value={Math.min(travellers, maxTravellers)} min={1} max={maxTravellers} onChange={setTravellers} />

        {noVisitorPrice && (
          <p className="border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-900">
            Visitor pricing isn&apos;t set for this trip yet. Contact us and we&apos;ll send a quote in USD.
          </p>
        )}

        <button
          type="submit"
          disabled={noVisitorPrice || (!isHotel && departures.length > 0 && !departureId)}
          className="btn btn-primary w-full !py-4"
        >
          {isHotel ? 'Check availability' : 'Continue to booking'}
          <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M4 10h12m-5-5l5 5-5 5" />
          </svg>
        </button>

        <ul className="space-y-2 text-xs text-navy-800/60">
          {['Price confirmed before you pay', 'Pay by eSewa, Khalti, ConnectIPS or card', 'Confirmation appears instantly in My Bookings'].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <svg className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.4} aria-hidden="true">
                <path d="M4.5 10.5l3.5 3.5 7.5-8" />
              </svg>
              {t}
            </li>
          ))}
        </ul>
        <p className="text-[11px] leading-relaxed text-navy-800/45">
          Read the <Link href="/refund-policy" className="underline hover:text-brand-600">cancellation policy</Link> before you book.
        </p>
      </div>
    </form>
  );
}
