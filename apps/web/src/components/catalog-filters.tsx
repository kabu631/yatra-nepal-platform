'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { CATEGORIES, EXPERIENCE_CATEGORIES } from '@/lib/categories';
import { dateError, dateOrderError, numberError, numberRangeError, optionalText } from '@/lib/validation';
import { useToday, useValidation } from '@/lib/use-validation';
import FieldError from './ui/field-error';

const DURATIONS = [
  { label: 'Any length', min: '', max: '' },
  { label: 'Day trips', min: '1', max: '1' },
  { label: '2 – 5 days', min: '2', max: '5' },
  { label: '6 – 14 days', min: '6', max: '14' },
  { label: '15+ days', min: '15', max: '' },
];

/** NPR paisa in the URL; rupees in the inputs. */
const toRupees = (paisa: string | null) => (paisa ? String(Math.round(Number(paisa) / 100)) : '');
const toPaisa = (rupees: string) => (rupees && Number(rupees) > 0 ? String(Math.round(Number(rupees) * 100)) : '');

function FilterForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const category = params.get('category') ?? '';
  const [location, setLocation] = useState(params.get('location') ?? '');
  const [minPrice, setMinPrice] = useState(toRupees(params.get('minPrice')));
  const [maxPrice, setMaxPrice] = useState(toRupees(params.get('maxPrice')));
  const [from, setFrom] = useState(params.get('departureFrom') ?? '');
  const [to, setTo] = useState(params.get('departureTo') ?? '');
  const duration = `${params.get('minDays') ?? ''}-${params.get('maxDays') ?? ''}`;
  const today = useToday();
  const uid = useId();
  const { errors, check, clear, invalid, formRef } = useValidation<'location' | 'minPrice' | 'maxPrice' | 'from' | 'to'>();

  // Keep inputs in sync when the URL changes (chips removed, back button).
  useEffect(() => {
    setLocation(params.get('location') ?? '');
    setMinPrice(toRupees(params.get('minPrice')));
    setMaxPrice(toRupees(params.get('maxPrice')));
    setFrom(params.get('departureFrom') ?? '');
    setTo(params.get('departureTo') ?? '');
  }, [params]);

  function push(update: Record<string, string>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(update)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    next.delete('show');
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    onDone?.();
  }

  function apply(e: FormEvent) {
    e.preventDefault();
    const priceRule = { min: 0, max: 10_000_000, integer: true };
    const valid = check({
      location: optionalText(location, 'destination', 100),
      minPrice: numberError(minPrice, 'the minimum price', priceRule),
      maxPrice: numberError(maxPrice, 'the maximum price', priceRule) ?? numberRangeError(minPrice, maxPrice, 'maximum price'),
      from: dateError(from, 'the start date', { min: today, minMessage: 'Choose today or a later date.' }),
      to:
        dateError(to, 'the end date', { min: today, minMessage: 'Choose today or a later date.' }) ??
        dateOrderError(from, to, { message: 'The end date can’t be before the start date.' }),
    });
    if (!valid) return;
    push({
      location: location.trim(),
      minPrice: toPaisa(minPrice),
      maxPrice: toPaisa(maxPrice),
      departureFrom: from,
      departureTo: to,
    });
  }

  return (
    <form ref={formRef} onSubmit={apply} noValidate className="space-y-8">
      <fieldset>
        <legend className="field-label">Experience</legend>
        <ul className="space-y-1">
          {[{ key: '', label: 'All experiences' }, ...EXPERIENCE_CATEGORIES.map((key) => ({ key, label: CATEGORIES[key].plural }))].map(({ key, label }) => {
            const active = category === key;
            return (
              <li key={key || 'all'}>
                <button
                  type="button"
                  onClick={() => push({ category: key })}
                  aria-pressed={active}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm font-semibold transition-colors ${
                    active ? 'bg-navy-800 text-white' : 'text-navy-800/75 hover:bg-sand-100 hover:text-navy-800'
                  }`}
                >
                  {label}
                  {active && <span className="h-1.5 w-1.5 bg-brand-500" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="field-label">Trip length</legend>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map((d) => {
            const active = duration === `${d.min}-${d.max}`;
            return (
              <button
                key={d.label}
                type="button"
                onClick={() => push({ minDays: d.min, maxDays: d.max })}
                aria-pressed={active}
                className={`border px-3 py-1.5 text-xs font-bold transition-colors ${
                  active ? 'border-navy-800 bg-navy-800 text-white' : 'border-sand-300 text-navy-800/75 hover:border-navy-800'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor={`${uid}-location`} className="field-label">Destination</label>
        <input
          id={`${uid}-location`}
          value={location}
          maxLength={100}
          onChange={(e) => {
            setLocation(e.target.value);
            clear('location');
          }}
          placeholder="Pokhara, Khumbu…"
          className="field"
          {...invalid('location', `${uid}-location`)}
        />
        <FieldError id={`${uid}-location`} message={errors.location} />
      </div>

      <fieldset>
        <legend className="field-label">Price per person (NPR)</legend>
        <div className="grid grid-cols-2 gap-2">
          <input
            id={`${uid}-min`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              clear('minPrice', 'maxPrice');
            }}
            placeholder="Min"
            aria-label="Minimum price in rupees"
            className="field"
            {...invalid('minPrice', `${uid}-min`)}
          />
          <input
            id={`${uid}-max`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              clear('maxPrice');
            }}
            placeholder="Max"
            aria-label="Maximum price in rupees"
            className="field"
            {...invalid('maxPrice', `${uid}-max`)}
          />
        </div>
        <FieldError id={`${uid}-min`} message={errors.minPrice} />
        <FieldError id={`${uid}-max`} message={errors.maxPrice} />
      </fieldset>

      <fieldset>
        <legend className="field-label">Departing between</legend>
        <div className="space-y-2">
          <div>
            <label className="flex items-center gap-3">
              <span className="w-9 shrink-0 text-xs font-bold text-navy-800/55">From</span>
              <input
                id={`${uid}-from`}
                type="date"
                suppressHydrationWarning
                min={today || undefined}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  clear('from', 'to');
                }}
                aria-label="Departing from"
                className="field min-w-0 flex-1 !px-3 text-sm"
                {...invalid('from', `${uid}-from`)}
              />
            </label>
            <FieldError id={`${uid}-from`} message={errors.from} />
          </div>
          <div>
            <label className="flex items-center gap-3">
              <span className="w-9 shrink-0 text-xs font-bold text-navy-800/55">To</span>
              <input
                id={`${uid}-to`}
                type="date"
                suppressHydrationWarning
                min={from || today || undefined}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  clear('to');
                }}
                aria-label="Departing until"
                className="field min-w-0 flex-1 !px-3 text-sm"
                {...invalid('to', `${uid}-to`)}
              />
            </label>
            <FieldError id={`${uid}-to`} message={errors.to} />
          </div>
        </div>
      </fieldset>

      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary flex-1">Apply</button>
        <Link href={category ? `${pathname}?category=${category}` : pathname} onClick={onDone} className="btn btn-outline">
          Reset
        </Link>
      </div>
    </form>
  );
}

/** Sidebar on desktop; a slide-over drawer behind a "Filters" button on phones. */
export default function CatalogFilters({ activeCount }: { activeCount: number }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <div className="hidden border border-brand-500/70 bg-white p-6 shadow-card lg:block">
        <div className="mb-6 flex items-center justify-between border-b border-sand-200 pb-4">
          <p className="text-base font-extrabold text-navy-800">Filters</p>
          {activeCount > 0 && <span className="bg-brand-500 px-2 py-0.5 text-[11px] font-extrabold text-white">{activeCount} active</span>}
        </div>
        <FilterForm />
      </div>

      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline w-full lg:hidden" aria-expanded={open} aria-controls="filter-drawer">
        Filters{activeCount > 0 ? ` (${activeCount})` : ''}
      </button>

      <div id="filter-drawer" className={`fixed inset-0 z-[60] lg:hidden ${open ? 'visible' : 'invisible'}`} role="dialog" aria-modal="true" aria-label="Filters">
        <button type="button" aria-label="Close filters" onClick={() => setOpen(false)} className={`absolute inset-0 bg-navy-950/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute inset-y-0 right-0 w-[min(24rem,90vw)] overflow-y-auto bg-sand-50 p-6 shadow-lift transition-transform duration-500 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="mb-6 flex items-center justify-between">
            <p className="text-lg font-extrabold text-navy-800">Filters</p>
            <button type="button" onClick={() => setOpen(false)} className="p-2 text-navy-800/60 hover:text-navy-800" aria-label="Close filters">
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
          {open && <FilterForm onDone={() => setOpen(false)} />}
        </div>
      </div>
    </>
  );
}
