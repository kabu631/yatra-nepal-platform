'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { addDays, dateError, dateOrderError, optionalText, requiredText } from '@/lib/validation';
import { useToday, useValidation } from '@/lib/use-validation';
import FieldError from '../ui/field-error';
import ScrollTrack from '../ui/scroll-track';

export type SearchTab = 'tours' | 'flights' | 'hotels' | 'buses';

const TABS: Array<{ id: SearchTab; label: string; icon: ReactNode }> = [
  {
    id: 'tours',
    label: 'Tours & treks',
    icon: <path d="M3 20l6.5-11 4 6.5 2.5-4L21 20H3zm12-13a2 2 0 100-4 2 2 0 000 4z" />,
  },
  {
    id: 'flights',
    label: 'Flights',
    icon: <path d="M2.5 13.5l7-2.5V5a1.5 1.5 0 013 0v6l7 2.5v2l-7-1.8V18l2 1.5V21L12 20l-3.5 1v-1.5l2-1.5v-4.3l-8 1.8z" />,
  },
  {
    id: 'hotels',
    label: 'Hotels',
    icon: <path d="M3 20V6m0 8h18v6M3 10h7a2 2 0 012 2v2M15 10h3a3 3 0 013 3v1M6.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />,
  },
  {
    id: 'buses',
    label: 'Buses',
    icon: <path d="M6 18v2m12-2v2M5 4h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zm-1 6h16M8 14.5h.01M16 14.5h.01" />,
  },
];

const DESTINATIONS = ['Everest', 'Annapurna', 'Pokhara', 'Chitwan', 'Kathmandu', 'Mustang', 'Lumbini', 'Langtang', 'Manaslu', 'Bhaktapur'];
const DOMESTIC_CITIES = ['Kathmandu', 'Pokhara', 'Lukla', 'Jomsom', 'Bharatpur', 'Bhairahawa', 'Biratnagar', 'Nepalgunj', 'Dhangadhi'];
const INTL_CITIES = ['Kathmandu', 'Delhi', 'Doha', 'Dubai', 'Bangkok', 'Singapore', 'Kuala Lumpur', 'Hong Kong', 'London'];
const BUS_CITIES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Lumbini', 'Bhairahawa', 'Biratnagar', 'Birgunj', 'Butwal', 'Janakpur', 'Dharan'];

/** How far ahead each service can be searched. */
const MAX_DAYS_AHEAD = 365;
const MAX_NIGHTS = 30;

const sameCity = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Field({ label, children, className = '', id, error }: { label: string; children: ReactNode; className?: string; id?: string; error?: string }) {
  return (
    <div className={`min-w-0 text-left ${className}`}>
      <label className="block">
        <span className="field-label">{label}</span>
        {children}
      </label>
      {id && <FieldError id={id} message={error} />}
    </div>
  );
}

type SearchField = 'where' | 'from' | 'to' | 'depart' | 'return' | 'stayAt' | 'checkIn' | 'checkOut' | 'busFrom' | 'busTo' | 'busDate';

/** A row of one-tap suggestions — the same height as the flight options row. */
function QuickPicks({ label, items }: { label: string; items: Array<{ text: string; onPick: () => void }> }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">{label}</span>
      {items.map((item) => (
        <button
          key={item.text}
          type="button"
          onClick={item.onPick}
          className="border border-sand-300 px-3 py-1.5 text-[11px] font-bold text-navy-800/70 transition-colors hover:border-navy-800 hover:text-navy-800"
        >
          {item.text}
        </button>
      ))}
    </div>
  );
}

function SubmitButton({ children }: { children: ReactNode }) {
  return (
    <button type="submit" className="btn btn-primary h-[50px] w-full">
      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="5.5" />
        <path d="M13 13l4 4" />
      </svg>
      {children}
    </button>
  );
}

/** Pre-filled values, e.g. the current search on a results page. */
export interface SearchDefaults {
  where?: string;
  category?: string;
  from?: string;
  to?: string;
  date?: string;
  returnDate?: string;
  scope?: 'domestic' | 'international';
  passengers?: number;
  cabin?: string;
  location?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}

interface Props {
  tab: SearchTab;
  onTabChange?: (tab: SearchTab) => void;
  /** Hide the tab bar (results pages show a single service). */
  single?: boolean;
  defaults?: SearchDefaults;
}

/** Search across every service: tours, flights, hotels and buses. */
export default function SearchWidget({ tab, onTabChange, single = false, defaults = {} }: Props) {
  const router = useRouter();
  const tabsRef = useRef<HTMLDivElement>(null);
  const today = useToday();
  const lastDay = today ? addDays(today, MAX_DAYS_AHEAD) : '';
  const { errors, check, clear, invalid, formRef, setErrors } = useValidation<SearchField, HTMLDivElement>();
  const futureDate = (value: string, label: string, required = false) =>
    dateError(value, label, {
      required,
      min: today,
      max: lastDay,
      minMessage: 'Choose today or a later date.',
      maxMessage: `You can search up to ${MAX_DAYS_AHEAD} days ahead.`,
    });

  // Tours
  const [where, setWhere] = useState(defaults.where ?? '');
  const [category, setCategory] = useState(defaults.category ?? '');
  const [budget, setBudget] = useState('');

  // Flights
  const [flightScope, setFlightScope] = useState<'domestic' | 'international'>(defaults.scope ?? 'domestic');
  const [roundTrip, setRoundTrip] = useState(Boolean(defaults.returnDate));
  const [from, setFrom] = useState(tab === 'flights' && defaults.from ? defaults.from : 'Kathmandu');
  const [to, setTo] = useState(tab === 'flights' ? defaults.to ?? '' : '');
  const [departDate, setDepartDate] = useState(tab === 'flights' ? defaults.date ?? '' : '');
  const [returnDate, setReturnDate] = useState(defaults.returnDate ?? '');
  const [passengers, setPassengers] = useState(defaults.passengers ?? 1);
  const [cabin, setCabin] = useState(defaults.cabin ?? 'economy');

  // Hotels
  const [stayAt, setStayAt] = useState(defaults.location ?? '');
  const [checkIn, setCheckIn] = useState(defaults.checkIn ?? '');
  const [checkOut, setCheckOut] = useState(defaults.checkOut ?? '');
  const [guests, setGuests] = useState(defaults.guests ?? 2);

  // Buses
  const [busFrom, setBusFrom] = useState(tab === 'buses' && defaults.from ? defaults.from : 'Kathmandu');
  const [busTo, setBusTo] = useState(tab === 'buses' ? defaults.to ?? '' : '');
  const [busDate, setBusDate] = useState(tab === 'buses' ? defaults.date ?? '' : '');

  function dayAfter(date: string) {
    return date ? addDays(date, 1) : today;
  }

  function go(path: string, params: Record<string, string | number | undefined | false>) {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== false && value !== '') q.set(key, String(value));
    }
    const qs = q.toString();
    router.push(qs ? `${path}?${qs}` : path);
  }

  function searchTours(e: FormEvent) {
    e.preventDefault();
    if (!check({ where: optionalText(where, 'destination', 100) })) return;
    const [min, max] = budget ? budget.split('-') : [];
    go('/catalog', {
      q: where.trim() || undefined,
      category: category || undefined,
      minPrice: min ? Number(min) * 100 : undefined,
      maxPrice: max ? Number(max) * 100 : undefined,
    });
  }

  function searchFlights(e: FormEvent) {
    e.preventDefault();
    const valid = check({
      from: requiredText(from, 'where you’re flying from', { max: 60 }),
      to:
        requiredText(to, 'where you’re flying to', { max: 60 }) ??
        (sameCity(from, to) ? 'Choose a different city from where you’re leaving.' : undefined),
      depart: futureDate(departDate, 'a departure date', true),
      return: roundTrip
        ? futureDate(returnDate, 'a return date', true) ??
          dateOrderError(departDate, returnDate, { message: 'The return can’t be before the departure.' })
        : undefined,
    });
    if (!valid) return;
    go('/flights', {
      from,
      to,
      date: departDate,
      return: roundTrip && returnDate,
      trip: roundTrip ? 'round-trip' : 'one-way',
      type: flightScope,
      cabin: cabin !== 'economy' && cabin,
      passengers: passengers > 1 && passengers,
    });
  }

  function searchHotels(e: FormEvent) {
    e.preventDefault();
    const nightsOk = checkIn && checkOut && checkOut > checkIn && checkOut <= addDays(checkIn, MAX_NIGHTS);
    const valid = check({
      stayAt: optionalText(stayAt, 'destination', 100),
      checkIn: futureDate(checkIn, 'a check-in date', Boolean(checkOut)),
      checkOut:
        futureDate(checkOut, 'a check-out date', Boolean(checkIn)) ??
        dateOrderError(checkIn, checkOut, { strict: true, message: 'Check-out must be after check-in.' }) ??
        (checkIn && checkOut && !nightsOk ? `Stays can be up to ${MAX_NIGHTS} nights.` : undefined),
    });
    if (!valid) return;
    go('/hotels', { location: stayAt.trim(), checkin: checkIn, checkout: checkOut, guests });
  }

  function searchBuses(e: FormEvent) {
    e.preventDefault();
    const valid = check({
      busFrom: requiredText(busFrom, 'where you’re leaving from', { max: 60 }),
      busTo:
        requiredText(busTo, 'where you’re going', { max: 60 }) ??
        (sameCity(busFrom, busTo) ? 'Choose a different city from where you’re leaving.' : undefined),
      busDate: futureDate(busDate, 'a travel date'),
    });
    if (!valid) return;
    go('/buses', { from: busFrom, to: busTo, date: busDate });
  }

  const flightCities = flightScope === 'domestic' ? DOMESTIC_CITIES : INTL_CITIES;

  // Results pages (single) show one form; the home page keeps all four mounted.
  const show = (id: SearchTab) => !single || id === tab;
  // On desktop the panels share one grid cell; inactive ones keep their space but are
  // hidden from sight, keyboard and screen readers, and everything is bottom-aligned so
  // the input row and button sit in exactly the same place on every tab. On smaller
  // screens (fields stacked, hero anchored to the top) only the active panel takes space.
  const panelClass = (id: SearchTab) => `[grid-area:1/1] self-end ${id === tab ? '' : 'hidden lg:block lg:invisible'}`;

  return (
    <div id="search" className="w-full">
      {!single && (
      <>
      {/* The native scrollbar is hidden (phones fade it out); ScrollTrack below stays visible. */}
      <div ref={tabsRef} role="tablist" aria-label="What are you booking?" className="no-scrollbar flex overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`search-panel-${t.id}`}
              id={`search-tab-${t.id}`}
              onClick={(e) => {
                setErrors({});
                onTabChange?.(t.id);
                e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
              }}
              className={`flex shrink-0 items-center gap-2 px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-[0.14em] transition-colors sm:px-6 ${
                active ? 'bg-white text-navy-800' : 'bg-navy-950/55 text-white/80 backdrop-blur-md hover:bg-navy-950/75 hover:text-white'
              }`}
            >
              <svg className={`h-4 w-4 ${active ? 'text-brand-500' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden="true">
                {t.icon}
              </svg>
              {t.label}
            </button>
          );
        })}
      </div>
      <ScrollTrack target={tabsRef} />
      </>
      )}

      {/* Every panel sits in the same grid cell and only the active one is visible, so
          the card is always as tall as the tallest panel: switching tabs never moves
          the form (or the hero around it). */}
      <div ref={formRef} className="grid bg-white p-4 shadow-lift sm:p-6">
        {show('tours') && (
          <form id="search-panel-tours" role="tabpanel" aria-labelledby="search-tab-tours" aria-hidden={tab !== 'tours'} onSubmit={searchTours} noValidate className={`space-y-4 ${panelClass('tours')}`}>
            <QuickPicks label="Popular" items={['Everest', 'Annapurna', 'Pokhara', 'Chitwan', 'Mustang'].map((d) => ({ text: d, onPick: () => setWhere(d) }))} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:gap-4">
            <Field label="Where to?" id="search-where" error={errors.where}>
              <input
                id="search-where"
                list="destinations"
                maxLength={100}
                value={where}
                onChange={(e) => {
                  setWhere(e.target.value);
                  clear('where');
                }}
                placeholder="Everest, Pokhara, Chitwan…"
                className="field"
                {...invalid('where', 'search-where')}
              />
              <datalist id="destinations">
                {DESTINATIONS.map((d) => <option key={d} value={d} />)}
              </datalist>
            </Field>
            <Field label="Experience">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="field cursor-pointer">
                <option value="">Any experience</option>
                <option value="TREKKING">Trekking</option>
                <option value="EXPEDITION">Expeditions</option>
                <option value="ADVENTURE">Adventure</option>
                <option value="SPIRITUAL_CULTURAL">Spiritual &amp; cultural</option>
                <option value="TOUR_TRAVEL">Tours &amp; safaris</option>
                <option value="TOUR_PACKAGE">Tour packages</option>
              </select>
            </Field>
            <Field label="Budget (NPR)">
              <select value={budget} onChange={(e) => setBudget(e.target.value)} className="field cursor-pointer">
                <option value="">Any budget</option>
                <option value="0-5000">Under 5,000</option>
                <option value="5000-20000">5,000 – 20,000</option>
                <option value="20000-50000">20,000 – 50,000</option>
                <option value="50000-150000">50,000 – 1.5 lakh</option>
                <option value="150000-">1.5 lakh +</option>
              </select>
            </Field>
            <div className="flex flex-col sm:col-span-2 lg:col-span-1">
              {/* Same height as a field label, so the button lines up with the inputs even when a message shows below one. */}
              <span className="field-label invisible hidden lg:block" aria-hidden="true">Search</span>
              <SubmitButton>Find trips</SubmitButton>
            </div>
            </div>
          </form>
        )}

        {show('flights') && (
          <form id="search-panel-flights" role="tabpanel" aria-labelledby="search-tab-flights" aria-hidden={tab !== 'flights'} onSubmit={searchFlights} noValidate className={`space-y-4 ${panelClass('flights')}`}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex border border-sand-300">
                {(['domestic', 'international'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => {
                      setFlightScope(scope);
                      setTo('');
                    }}
                    className={`px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] transition-colors ${
                      flightScope === scope ? 'bg-navy-800 text-white' : 'text-navy-800/60 hover:text-navy-800'
                    }`}
                  >
                    {scope}
                  </button>
                ))}
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-navy-800">
                <input type="checkbox" checked={roundTrip} onChange={(e) => { setRoundTrip(e.target.checked); clear('return'); }} className="h-4 w-4 accent-brand-500" />
                Return trip
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-navy-800">
                <span className="sr-only">Passengers</span>
                <select value={passengers} onChange={(e) => setPassengers(Number(e.target.value))} className="cursor-pointer border-b border-sand-300 bg-transparent py-1 font-bold focus:outline-none">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option key={n} value={n}>{n} passenger{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </label>
              {flightScope === 'international' && (
                <label className="flex items-center gap-2 text-xs font-bold text-navy-800">
                  <span className="sr-only">Cabin</span>
                  <select value={cabin} onChange={(e) => setCabin(e.target.value)} className="cursor-pointer border-b border-sand-300 bg-transparent py-1 font-bold focus:outline-none">
                    <option value="economy">Economy</option>
                    <option value="premium">Premium economy</option>
                    <option value="business">Business</option>
                    <option value="first">First</option>
                  </select>
                </label>
              )}
            </div>
            <div className={`grid gap-3 sm:grid-cols-2 lg:gap-4 ${roundTrip ? 'lg:grid-cols-[1fr_1fr_0.8fr_0.8fr_auto]' : 'lg:grid-cols-[1fr_1fr_0.9fr_auto]'}`}>
              <Field label="From" id="search-flight-from" error={errors.from}>
                <input
                  id="search-flight-from"
                  list="flight-cities"
                  required
                  maxLength={60}
                  value={from}
                  onChange={(e) => {
                    setFrom(e.target.value);
                    clear('from', 'to');
                  }}
                  placeholder="Kathmandu"
                  className="field"
                  {...invalid('from', 'search-flight-from')}
                />
              </Field>
              <Field label="To" id="search-flight-to" error={errors.to}>
                <input
                  id="search-flight-to"
                  list="flight-cities"
                  required
                  maxLength={60}
                  value={to}
                  onChange={(e) => {
                    setTo(e.target.value);
                    clear('to');
                  }}
                  placeholder={flightScope === 'domestic' ? 'Pokhara, Lukla…' : 'Doha, Delhi…'}
                  className="field"
                  {...invalid('to', 'search-flight-to')}
                />
              </Field>
              <datalist id="flight-cities">
                {flightCities.map((c) => <option key={c} value={c} />)}
              </datalist>
              <Field label="Depart" id="search-depart" error={errors.depart}>
                <input
                  id="search-depart"
                  type="date"
                  required
                  suppressHydrationWarning
                  min={today}
                  max={lastDay}
                  value={departDate}
                  onChange={(e) => {
                    setDepartDate(e.target.value);
                    if (returnDate && returnDate < e.target.value) setReturnDate(e.target.value);
                    clear('depart', 'return');
                  }}
                  className="field"
                  {...invalid('depart', 'search-depart')}
                />
              </Field>
              {roundTrip && (
                <Field label="Return" id="search-return" error={errors.return}>
                  <input
                    id="search-return"
                    type="date"
                    required
                    suppressHydrationWarning
                    min={departDate || today}
                    max={lastDay}
                    value={returnDate}
                    onChange={(e) => {
                      setReturnDate(e.target.value);
                      clear('return');
                    }}
                    className="field"
                    {...invalid('return', 'search-return')}
                  />
                </Field>
              )}
              <div className="flex flex-col sm:col-span-2 lg:col-span-1">
              {/* Same height as a field label, so the button lines up with the inputs even when a message shows below one. */}
              <span className="field-label invisible hidden lg:block" aria-hidden="true">Search</span>
                <SubmitButton>Search flights</SubmitButton>
              </div>
            </div>
          </form>
        )}

        {show('hotels') && (
          <form id="search-panel-hotels" role="tabpanel" aria-labelledby="search-tab-hotels" aria-hidden={tab !== 'hotels'} onSubmit={searchHotels} noValidate className={`space-y-4 ${panelClass('hotels')}`}>
            <QuickPicks label="Popular" items={['Pokhara', 'Kathmandu', 'Chitwan', 'Nagarkot'].map((d) => ({ text: d, onPick: () => setStayAt(d) }))} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.9fr_0.9fr_0.7fr_auto] lg:gap-4">
            <Field label="Destination" id="search-stay" error={errors.stayAt}>
              <input
                id="search-stay"
                list="destinations"
                maxLength={100}
                value={stayAt}
                onChange={(e) => {
                  setStayAt(e.target.value);
                  clear('stayAt');
                }}
                placeholder="Pokhara, Nagarkot, Chitwan…"
                className="field"
                {...invalid('stayAt', 'search-stay')}
              />
            </Field>
            <Field label="Check-in" id="search-checkin" error={errors.checkIn}>
              <input
                id="search-checkin"
                type="date"
                suppressHydrationWarning
                min={today}
                max={lastDay}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  if (checkOut && checkOut <= e.target.value) setCheckOut('');
                  clear('checkIn', 'checkOut');
                }}
                className="field"
                {...invalid('checkIn', 'search-checkin')}
              />
            </Field>
            <Field label="Check-out" id="search-checkout" error={errors.checkOut}>
              <input
                id="search-checkout"
                type="date"
                suppressHydrationWarning
                min={dayAfter(checkIn)}
                max={checkIn ? addDays(checkIn, MAX_NIGHTS) : lastDay}
                value={checkOut}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  clear('checkIn', 'checkOut');
                }}
                className="field"
                {...invalid('checkOut', 'search-checkout')}
              />
            </Field>
            <Field label="Guests">
              <select value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="field cursor-pointer">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </Field>
            <div className="flex flex-col sm:col-span-2 lg:col-span-1">
              {/* Same height as a field label, so the button lines up with the inputs even when a message shows below one. */}
              <span className="field-label invisible hidden lg:block" aria-hidden="true">Search</span>
              <SubmitButton>Find stays</SubmitButton>
            </div>
            </div>
          </form>
        )}

        {show('buses') && (
          <form id="search-panel-buses" role="tabpanel" aria-labelledby="search-tab-buses" aria-hidden={tab !== 'buses'} onSubmit={searchBuses} noValidate className={`space-y-4 ${panelClass('buses')}`}>
            <QuickPicks
              label="Popular routes"
              items={[
                ['Kathmandu', 'Pokhara'],
                ['Kathmandu', 'Chitwan'],
                ['Pokhara', 'Chitwan'],
              ].map(([a, b]) => ({ text: `${a} → ${b}`, onPick: () => { setBusFrom(a); setBusTo(b); } }))}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.9fr_auto] lg:gap-4">
            <Field label="From" id="search-bus-from" error={errors.busFrom}>
              <input
                id="search-bus-from"
                list="bus-cities"
                required
                maxLength={60}
                value={busFrom}
                onChange={(e) => {
                  setBusFrom(e.target.value);
                  clear('busFrom', 'busTo');
                }}
                className="field"
                {...invalid('busFrom', 'search-bus-from')}
              />
            </Field>
            <Field label="To" id="search-bus-to" error={errors.busTo}>
              <input
                id="search-bus-to"
                list="bus-cities"
                required
                maxLength={60}
                value={busTo}
                onChange={(e) => {
                  setBusTo(e.target.value);
                  clear('busTo');
                }}
                placeholder="Pokhara, Chitwan…"
                className="field"
                {...invalid('busTo', 'search-bus-to')}
              />
            </Field>
            <datalist id="bus-cities">
              {BUS_CITIES.map((c) => <option key={c} value={c} />)}
            </datalist>
            <Field label="Travel date" id="search-bus-date" error={errors.busDate}>
              <input
                id="search-bus-date"
                type="date"
                suppressHydrationWarning
                min={today}
                max={lastDay}
                value={busDate}
                onChange={(e) => {
                  setBusDate(e.target.value);
                  clear('busDate');
                }}
                className="field"
                {...invalid('busDate', 'search-bus-date')}
              />
            </Field>
            <div className="flex flex-col sm:col-span-2 lg:col-span-1">
              {/* Same height as a field label, so the button lines up with the inputs even when a message shows below one. */}
              <span className="field-label invisible hidden lg:block" aria-hidden="true">Search</span>
              <SubmitButton>Find buses</SubmitButton>
            </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
