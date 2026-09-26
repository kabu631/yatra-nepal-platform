'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { adminApi, ApiError, type DepartureSummary, type ProductDetail } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import { dateError, dateOrderError, numberError, todayLocal } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

/** Longest single departure (start to end). */
const MAX_SPAN_DAYS = 365;
import {
  AdminPageHeader, Alert, Badge, EmptyState, Field, Icon, LoadingBlock, MoneyInput, Panel,
} from '@/components/admin/ui';

interface FormState {
  startDate: string;
  endDate: string;
  totalSlots: number;
  priceAmount: number | undefined;
  foreignPriceAmount: number | undefined;
  repeat: number; // how many departures to create (new only)
  every: 7 | 14 | 30;
}

/** Categories whose duration is counted in days (the rest use hours or nights). */
const DAY_BASED = new Set(['TREKKING', 'EXPEDITION', 'ADVENTURE', 'TOUR_PACKAGE', 'TOUR_TRAVEL', 'SPIRITUAL_CULTURAL']);

const ADMIN_LIST: Record<string, string> = { HOTEL: '/admin/hotels', FLIGHT: '/admin/flights', BUS: '/admin/buses' };

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function addDays(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return isoDay(d);
}

function addMonths(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return isoDay(d);
}

export default function DeparturesPage() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [departures, setDepartures] = useState<DepartureSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [endTouched, setEndTouched] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [today, setToday] = useState('');

  const blank = useCallback(
    (p: ProductDetail | null): FormState => ({
      startDate: '',
      endDate: '',
      totalSlots: p?.maxGroupSize ?? 12,
      priceAmount: undefined,
      foreignPriceAmount: undefined,
      repeat: 1,
      every: 7,
    }),
    [],
  );
  const [form, setForm] = useState<FormState>(() => blank(null));

  // The admin's own calendar day (isoDay would give the UTC day).
  useEffect(() => setToday(todayLocal()), []);
  const v = useValidation<'start' | 'end' | 'seats' | 'price' | 'foreign'>();

  const load = useCallback(async () => {
    if (!token || !id) return;
    const [p, deps] = await Promise.all([adminApi.getProduct(id, token), adminApi.listDepartures(id, token)]);
    setProduct(p);
    setDepartures([...deps].sort((a, b) => a.startDate.localeCompare(b.startDate)));
    return p;
  }, [token, id]);

  useEffect(() => {
    load()
      .then((p) => p && setForm(blank(p)))
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load this listing.'))
      .finally(() => setLoading(false));
  }, [load, blank]);

  /** Suggested end date: trips span their duration; transport and stays default to the same day. */
  const endFor = useCallback(
    (start: string) => {
      if (!start || !product) return start;
      return DAY_BASED.has(product.category) ? addDays(start, Math.max(0, product.durationDays - 1)) : start;
    },
    [product],
  );

  function onStart(start: string) {
    setForm((f) => ({ ...f, startDate: start, endDate: endTouched && f.endDate >= start ? f.endDate : endFor(start) }));
  }

  function startEdit(d: DepartureSummary) {
    setEditingId(d.id);
    setEndTouched(true);
    setError('');
    v.setErrors({});
    setForm({
      startDate: d.startDate.slice(0, 10),
      endDate: d.endDate.slice(0, 10),
      totalSlots: d.totalSlots,
      priceAmount: d.priceAmount ?? undefined,
      foreignPriceAmount: d.foreignPriceAmount ?? undefined,
      repeat: 1,
      every: 7,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    v.setErrors({});
    setEditingId(null);
    setEndTouched(false);
    setForm(blank(product));
  }

  /** The start dates a "new" submission will create. */
  const schedule = useMemo(() => {
    if (!form.startDate || editingId) return form.startDate ? [form.startDate] : [];
    return Array.from({ length: form.repeat }, (_, i) =>
      form.every === 30 ? addMonths(form.startDate, i) : addDays(form.startDate, i * form.every),
    );
  }, [form.startDate, form.repeat, form.every, editingId]);

  async function save() {
    if (!token || !id) return;
    setError('');
    setNotice('');
    const editing = editingId ? departures.find((d) => d.id === editingId) : undefined;
    const originalStart = editing?.startDate.slice(0, 10);
    const valid = v.check({
      // A date that is already in the past may be kept when editing, but not moved to.
      start: dateError(form.startDate, 'a start date', {
        required: true,
        min: form.startDate === originalStart ? undefined : today,
        minMessage: 'Choose today or a later date.',
      }),
      end:
        dateError(form.endDate, 'an end date', { required: true }) ??
        dateOrderError(form.startDate, form.endDate, { message: 'The end date can’t be before the start date.' }) ??
        (form.startDate && form.endDate > addDays(form.startDate, MAX_SPAN_DAYS)
          ? `A departure can last at most ${MAX_SPAN_DAYS} days.`
          : undefined),
      seats:
        numberError(form.totalSlots, 'the number of seats', { required: true, min: 1, max: 10_000, integer: true }) ??
        (editing && form.totalSlots < editing.bookedSlots
          ? `${editing.bookedSlots} seats are already booked — it can’t be fewer.`
          : undefined),
      price: form.priceAmount === 0 ? 'Enter a price above zero, or leave it empty.' : undefined,
      foreign: form.foreignPriceAmount === 0 ? 'Enter a price above zero, or leave it empty.' : undefined,
    });
    if (!valid) return;

    const span = Math.round((Date.parse(form.endDate) - Date.parse(form.startDate)) / 86_400_000);
    const currency = product?.priceCurrency ?? 'NPR';
    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updateDeparture(
          editingId,
          {
            startDate: form.startDate,
            endDate: form.endDate,
            totalSlots: form.totalSlots,
            priceAmount: form.priceAmount ?? null,
            priceCurrency: currency,
            foreignPriceAmount: form.foreignPriceAmount ?? null,
          },
          token,
        );
        setNotice('Departure updated.');
      } else {
        for (const start of schedule) {
          await adminApi.addDeparture(
            id,
            {
              startDate: start,
              endDate: addDays(start, span),
              totalSlots: form.totalSlots,
              ...(form.priceAmount !== undefined ? { priceAmount: form.priceAmount, priceCurrency: currency } : {}),
              ...(form.foreignPriceAmount !== undefined ? { foreignPriceAmount: form.foreignPriceAmount } : {}),
            },
            token,
          );
        }
        setNotice(schedule.length === 1 ? 'Departure added — it’s bookable now.' : `${schedule.length} departures added — they’re bookable now.`);
      }
      resetForm();
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Saving failed — please try again.');
      await load().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  }

  async function remove(d: DepartureSummary) {
    if (!token) return;
    if (!confirm(`Delete the ${formatDate(d.startDate)} departure?`)) return;
    setError('');
    try {
      await adminApi.deleteDeparture(d.id, token);
      if (editingId === d.id) resetForm();
      setNotice('Departure deleted.');
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not delete that departure.');
    }
  }

  if (loading) return <LoadingBlock label="Loading dates" />;
  if (!product) return <Alert>{error || 'Listing not found.'}</Alert>;

  const info = categoryInfo(product.category);
  const upcoming = departures.filter((d) => d.endDate.slice(0, 10) >= today);
  const past = departures.filter((d) => d.endDate.slice(0, 10) < today);
  const list = showPast ? [...past, ...upcoming] : upcoming;
  const localCurrency = product.priceCurrency === 'USD' ? 'USD' : 'NPR';

  return (
    <div>
      <AdminPageHeader
        eyebrow={`Dates · ${info.label}`}
        title={product.title}
        description={`Base price ${formatPrice(product.priceAmount, product.priceCurrency)}${
          product.foreignPriceAmount != null ? ` · ${formatPrice(product.foreignPriceAmount, 'USD')}` : ''
        } · ${product.maxGroupSize} seats per departure by default`}
        actions={
          <>
            <Link href={ADMIN_LIST[product.category] ?? '/admin/tours'} className="btn btn-light btn-sm">
              ← Back
            </Link>
            <Link href={`/catalog/${product.slug}`} target="_blank" className="btn btn-light btn-sm">
              View listing <Icon name="external" className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {(error || notice) && <div className="mb-5">{error ? <Alert>{error}</Alert> : <Alert tone="success">{notice}</Alert>}</div>}

      <div className="grid items-start gap-6 xl:grid-cols-[26rem_minmax(0,1fr)]">
        {/* ── Form ── */}
        <Panel
          className="xl:sticky xl:top-24"
          title={editingId ? 'Edit departure' : 'Add departures'}
          description={editingId ? 'Changes apply to new bookings straight away.' : 'Create one date, or a repeating schedule.'}
        >
          <form
            ref={v.formRef}
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts" htmlFor="dep-start" required error={v.errors.start}>
                <input
                  id="dep-start"
                  type="date"
                  min={editingId ? undefined : today}
                  value={form.startDate}
                  onChange={(e) => {
                    onStart(e.target.value);
                    v.clear('start', 'end');
                  }}
                  className="field"
                  {...v.invalid('start', 'dep-start')}
                />
              </Field>
              <Field label="Ends" htmlFor="dep-end" required error={v.errors.end}>
                <input
                  id="dep-end"
                  type="date"
                  min={form.startDate || today}
                  value={form.endDate}
                  onChange={(e) => {
                    setEndTouched(true);
                    setForm((f) => ({ ...f, endDate: e.target.value }));
                    v.clear('end');
                  }}
                  className="field"
                  {...v.invalid('end', 'dep-end')}
                />
              </Field>
            </div>

            <Field label="Seats" htmlFor="dep-seats" required error={v.errors.seats} hint={editingId ? 'Can’t go below the seats already booked.' : undefined}>
              <input
                id="dep-seats"
                type="number"
                min={1}
                max={10000}
                value={form.totalSlots}
                onChange={(e) => {
                  setForm((f) => ({ ...f, totalSlots: Math.max(1, Math.floor(Number(e.target.value) || 1)) }));
                  v.clear('seats');
                }}
                className="field"
                {...v.invalid('seats', 'dep-seats')}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Price · Nepali" htmlFor="dep-price" error={v.errors.price}>
                <MoneyInput
                  id="dep-price"
                  currency={localCurrency}
                  value={form.priceAmount}
                  onChange={(amount) => {
                    setForm((f) => ({ ...f, priceAmount: amount }));
                    v.clear('price');
                  }}
                  placeholder={String(product.priceAmount / 100)}
                  invalid={Boolean(v.errors.price)}
                />
              </Field>
              <Field label="Price · international" htmlFor="dep-foreign" error={v.errors.foreign}>
                <MoneyInput
                  id="dep-foreign"
                  currency="USD"
                  value={form.foreignPriceAmount}
                  invalid={Boolean(v.errors.foreign)}
                  onChange={(amount) => {
                    setForm((f) => ({ ...f, foreignPriceAmount: amount }));
                    v.clear('foreign');
                  }}
                  placeholder={product.foreignPriceAmount != null ? String(product.foreignPriceAmount / 100) : '—'}
                />
              </Field>
            </div>
            <p className="-mt-1 text-xs text-navy-800/50">Leave prices empty to use the listing’s base price — fill them in for peak-season or discounted dates.</p>

            {!editingId && (
              <div className="border-t border-sand-200 pt-4">
                <p className="field-label">Repeat</p>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    aria-label="Number of departures"
                    value={form.repeat}
                    onChange={(e) => setForm((f) => ({ ...f, repeat: Number(e.target.value) }))}
                    className="field"
                  >
                    {[1, 2, 3, 4, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n === 1 ? 'Just this date' : `${n} departures`}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Repeat interval"
                    value={form.every}
                    disabled={form.repeat === 1}
                    onChange={(e) => setForm((f) => ({ ...f, every: Number(e.target.value) as FormState['every'] }))}
                    className="field disabled:opacity-50"
                  >
                    <option value={7}>every week</option>
                    <option value={14}>every 2 weeks</option>
                    <option value={30}>every month</option>
                  </select>
                </div>
                {schedule.length > 1 && (
                  <p className="mt-2 text-xs text-navy-800/55">
                    {schedule.map((d) => formatDate(d)).join(' · ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button type="submit" disabled={saving} className="btn btn-primary btn-sm flex-1">
                {saving ? 'Saving…' : editingId ? 'Save changes' : schedule.length > 1 ? `Add ${schedule.length} departures` : 'Add departure'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn btn-light btn-sm">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </Panel>

        {/* ── List ── */}
        <Panel
          title="Scheduled departures"
          description={`${upcoming.length} upcoming${past.length ? ` · ${past.length} past` : ''}`}
          action={
            past.length > 0 && (
              <button type="button" onClick={() => setShowPast((v) => !v)} className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy-800/60 hover:text-navy-800">
                {showPast ? 'Hide past' : 'Show past'}
              </button>
            )
          }
          bodyClassName=""
        >
          {list.length === 0 ? (
            <EmptyState
              icon={<Icon name="calendar" className="h-7 w-7" />}
              title="No upcoming departures"
              body="Travellers can only book dates listed here. Add the first one on the left."
            />
          ) : (
            <ul className="divide-y divide-sand-100">
              {list.map((d) => {
                const isPast = d.endDate.slice(0, 10) < today;
                const left = Math.max(0, d.totalSlots - d.bookedSlots);
                const pct = d.totalSlots ? Math.min(100, (d.bookedSlots / d.totalSlots) * 100) : 0;
                const [day, mon] = new Date(d.startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).split(' ');
                return (
                  <li
                    key={d.id}
                    className={`flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6 ${isPast ? 'opacity-50' : ''} ${editingId === d.id ? 'bg-brand-50' : ''}`}
                  >
                    <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center bg-navy-800 text-white">
                      <span className="text-lg font-extrabold leading-none">{day}</span>
                      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-400">{mon}</span>
                    </span>
                    <div className="min-w-[12rem] flex-1">
                      <p className="text-sm font-extrabold text-navy-800">
                        {formatDate(d.startDate)}
                        {d.endDate.slice(0, 10) !== d.startDate.slice(0, 10) && <> – {formatDate(d.endDate)}</>}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="h-1.5 w-32 bg-sand-200">
                          <span className={`block h-full ${left === 0 ? 'bg-red-500' : 'bg-brand-500'}`} style={{ width: `${pct}%` }} />
                        </span>
                        <span className="text-xs font-semibold text-navy-800/60">
                          {d.bookedSlots}/{d.totalSlots} booked
                        </span>
                        {left === 0 && !isPast && <Badge tone="danger">Full</Badge>}
                        {isPast && <Badge>Past</Badge>}
                      </div>
                    </div>
                    <div className="text-right">
                      {d.priceAmount != null ? (
                        <p className="text-sm font-extrabold tabular-nums text-navy-800">{formatPrice(d.priceAmount, d.priceCurrency)}</p>
                      ) : (
                        <p className="text-xs font-semibold text-navy-800/45">Base price</p>
                      )}
                      {d.foreignPriceAmount != null && <p className="text-xs font-semibold tabular-nums text-navy-800/55">{formatPrice(d.foreignPriceAmount, 'USD')}</p>}
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => startEdit(d)} className="btn btn-dark btn-sm !px-3 !py-2">
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(d)}
                        disabled={d.bookedSlots > 0}
                        title={d.bookedSlots > 0 ? 'Booked departures can’t be deleted' : 'Delete'}
                        aria-label={`Delete the ${formatDate(d.startDate)} departure`}
                        className="flex h-9 w-9 items-center justify-center text-navy-800/45 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                          <path d="M5 5l10 10M15 5L5 15" />
                        </svg>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
