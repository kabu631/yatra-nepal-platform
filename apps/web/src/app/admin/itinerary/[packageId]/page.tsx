'use client';

import { use, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { adminApi } from '@/lib/api';
import { AdminPageHeader, Alert, EmptyState, Field, Icon, LoadingBlock } from '@/components/admin/ui';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface ItineraryDay {
  key: string; // stable React key, independent of the day number
  dayNumber: number;
  title: string;
  description: string;
  meals: string[];
  accommodation: string;
  distance: string;
  elevation: string;
}

interface ApiDay {
  id?: string;
  dayNumber: number;
  title: string;
  description: string;
  meals?: string[];
  accommodation?: string | null;
  distance?: string | null;
  elevation?: string | null;
}

const MEALS = ['Breakfast', 'Lunch', 'Dinner'];

let seq = 0;
const newKey = () => `day-${Date.now()}-${seq++}`;

const fromApi = (d: ApiDay): ItineraryDay => ({
  key: d.id ?? newKey(),
  dayNumber: d.dayNumber,
  title: d.title,
  description: d.description,
  meals: d.meals ?? [],
  accommodation: d.accommodation ?? '',
  distance: d.distance ?? '',
  elevation: d.elevation ?? '',
});

const renumber = (days: ItineraryDay[]) => days.map((d, i) => ({ ...d, dayNumber: i + 1 }));

/** Content only (no React keys) — used to tell whether there are unsaved changes. */
const snapshot = (days: ItineraryDay[]) =>
  JSON.stringify(days.map((d) => [d.dayNumber, d.title, d.description, d.meals, d.accommodation, d.distance, d.elevation]));

export default function ItineraryBuilderPage({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = use(params);
  const { token } = useAuth();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [duration, setDuration] = useState<number | null>(null);
  const [days, setDays] = useState<ItineraryDay[]>([]);
  const [initial, setInitial] = useState(snapshot([]));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  // After a failed save, empty required fields are marked in red.
  const [showMissing, setShowMissing] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      adminApi.getProduct(packageId, token),
      fetch(`${API}/itinerary/${packageId}`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([product, list]: [{ title: string; slug: string; durationDays: number }, ApiDay[]]) => {
        setTitle(product.title);
        setSlug(product.slug);
        setDuration(product.durationDays);
        const loaded = (Array.isArray(list) ? list : []).map(fromApi);
        setDays(loaded);
        setInitial(snapshot(loaded));
      })
      .catch(() => setError('Could not load this trip.'))
      .finally(() => setLoading(false));
  }, [packageId, token]);

  const dirty = snapshot(days) !== initial;

  function addDay() {
    const day: ItineraryDay = { key: newKey(), dayNumber: days.length + 1, title: '', description: '', meals: [], accommodation: '', distance: '', elevation: '' };
    setDays((list) => [...list, day]);
    setOpenKey(day.key);
  }

  function fillToDuration() {
    if (!duration) return;
    setDays((list) =>
      renumber([
        ...list,
        ...Array.from({ length: Math.max(0, duration - list.length) }, () => ({
          key: newKey(), dayNumber: 0, title: '', description: '', meals: [], accommodation: '', distance: '', elevation: '',
        })),
      ]),
    );
  }

  const update = (key: string, patch: Partial<ItineraryDay>) => setDays((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= days.length) return;
    setDays((list) => {
      const next = [...list];
      [next[index], next[to]] = [next[to], next[index]];
      return renumber(next);
    });
  }

  function remove(key: string) {
    const day = days.find((d) => d.key === key);
    if (day && (day.title || day.description) && !confirm(`Remove day ${day.dayNumber}${day.title ? ` — “${day.title}”` : ''}?`)) return;
    setDays((list) => renumber(list.filter((d) => d.key !== key)));
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    // Check every day here: fields inside collapsed days can't show browser validation.
    const incomplete = days.find((d) => !d.title.trim() || !d.description.trim());
    if (incomplete) {
      setOpenKey(incomplete.key);
      setShowMissing(true);
      requestAnimationFrame(() => document.getElementById(`${incomplete.key}-${incomplete.title.trim() ? 'desc' : 'title'}`)?.focus());
      return setError(`Day ${incomplete.dayNumber} needs a title and a description.`);
    }
    if (days.length > 60) return setError('An itinerary can have at most 60 days.');
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`${API}/itinerary/admin/${packageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          days: days.map((d) => ({
            dayNumber: d.dayNumber,
            title: d.title.trim(),
            description: d.description.trim(),
            meals: d.meals,
            accommodation: d.accommodation.trim() || undefined,
            distance: d.distance.trim() || undefined,
            elevation: d.elevation.trim() || undefined,
          })),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(Array.isArray(body.message) ? body.message.join(' · ') : body.message ?? 'Saving failed');
      const saved = (body as ApiDay[]).map(fromApi);
      setDays(saved);
      setInitial(snapshot(saved));
      setNotice('Itinerary saved — it’s live on the trip page.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saving failed.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading itinerary" />;

  return (
    <form onSubmit={save}>
      <AdminPageHeader
        eyebrow="Itinerary"
        title={title || 'Itinerary'}
        description={`Day-by-day plan shown on the trip page${duration ? ` · the trip is ${duration} day${duration === 1 ? '' : 's'} long` : ''}.`}
        actions={
          <>
            <Link href="/admin/tours" className="btn btn-light btn-sm">
              ← Trips
            </Link>
            {slug && (
              <Link href={`/catalog/${slug}`} target="_blank" className="btn btn-light btn-sm">
                View <Icon name="external" className="h-4 w-4" />
              </Link>
            )}
            <button type="submit" disabled={saving || !dirty} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : dirty ? 'Save itinerary' : 'Saved'}
            </button>
          </>
        }
      />

      {(error || notice) && <div className="mb-5">{error ? <Alert>{error}</Alert> : <Alert tone="success">{notice}</Alert>}</div>}

      {days.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            icon={<Icon name="route" className="h-7 w-7" />}
            title="No days planned yet"
            body="Travellers love a clear day-by-day plan — it’s one of the most-read parts of a trip page."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={addDay} className="btn btn-primary btn-sm">
                  Add day 1
                </button>
                {duration && duration > 1 && (
                  <button type="button" onClick={fillToDuration} className="btn btn-light btn-sm">
                    Add all {duration} days
                  </button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[1.4rem] before:top-6 before:w-px before:bg-sand-300">
          {days.map((day, i) => {
            const open = openKey === day.key;
            const incomplete = !day.title.trim() || !day.description.trim();
            return (
              <li key={day.key} className={`relative border bg-white shadow-card ${open ? 'border-navy-800' : 'border-sand-200'}`}>
                <div className="flex items-center gap-3 px-4 py-3.5">
                  <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center text-xs font-extrabold text-white ${incomplete ? 'bg-amber-500' : 'bg-navy-800'}`}>
                    {day.dayNumber}
                  </span>
                  <button type="button" onClick={() => setOpenKey(open ? null : day.key)} className="min-w-0 flex-1 text-left" aria-expanded={open}>
                    <span className={`block truncate text-sm font-extrabold ${day.title ? 'text-navy-800' : 'text-navy-800/35'}`}>{day.title || 'Untitled day'}</span>
                    {!open && (
                      <span className="block truncate text-xs text-navy-800/45">
                        {[day.distance, day.elevation, day.accommodation, day.meals.join(', ')].filter(Boolean).join(' · ') || 'Click to add details'}
                      </span>
                    )}
                  </button>
                  <div className="flex shrink-0 items-center">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move day ${day.dayNumber} up`} className="flex h-8 w-8 items-center justify-center text-navy-800/45 hover:text-navy-800 disabled:opacity-25">
                      ↑
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === days.length - 1} aria-label={`Move day ${day.dayNumber} down`} className="flex h-8 w-8 items-center justify-center text-navy-800/45 hover:text-navy-800 disabled:opacity-25">
                      ↓
                    </button>
                    <button type="button" onClick={() => remove(day.key)} aria-label={`Remove day ${day.dayNumber}`} className="flex h-8 w-8 items-center justify-center text-navy-800/40 hover:bg-red-50 hover:text-red-700">
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                        <path d="M5 5l10 10M15 5L5 15" />
                      </svg>
                    </button>
                  </div>
                </div>
                {open && (
                  <div className="grid gap-4 border-t border-sand-200 px-4 pb-5 pt-4 sm:grid-cols-2 sm:pl-[3.75rem]">
                    <Field
                      label="Title"
                      htmlFor={`${day.key}-title`}
                      required
                      className="sm:col-span-2"
                      error={showMissing && !day.title.trim() ? 'Give this day a title.' : undefined}
                    >
                      <input
                        id={`${day.key}-title`}
                        maxLength={160}
                        value={day.title}
                        onChange={(e) => update(day.key, { title: e.target.value })}
                        placeholder="e.g. Fly to Lukla, trek to Phakding"
                        className="field"
                        aria-invalid={showMissing && !day.title.trim() ? true : undefined}
                        aria-describedby={showMissing && !day.title.trim() ? `${day.key}-title-error` : undefined}
                      />
                    </Field>
                    <Field
                      label="What happens"
                      htmlFor={`${day.key}-desc`}
                      required
                      className="sm:col-span-2"
                      error={showMissing && !day.description.trim() ? 'Describe what happens on this day.' : undefined}
                    >
                      <textarea
                        id={`${day.key}-desc`}
                        rows={4}
                        maxLength={5000}
                        value={day.description}
                        onChange={(e) => update(day.key, { description: e.target.value })}
                        placeholder="The route, the views, where you stop for lunch…"
                        className="field resize-y leading-relaxed"
                        aria-invalid={showMissing && !day.description.trim() ? true : undefined}
                        aria-describedby={showMissing && !day.description.trim() ? `${day.key}-desc-error` : undefined}
                      />
                    </Field>
                    <div>
                      <p className="field-label">Meals included</p>
                      <div className="flex flex-wrap gap-1.5">
                        {MEALS.map((m) => {
                          const on = day.meals.includes(m);
                          return (
                            <button
                              key={m}
                              type="button"
                              aria-pressed={on}
                              onClick={() => update(day.key, { meals: on ? day.meals.filter((x) => x !== m) : [...day.meals, m] })}
                              className={`border px-3 py-2 text-xs font-bold ${on ? 'border-navy-800 bg-navy-800 text-white' : 'border-sand-300 bg-white text-navy-800/65 hover:border-navy-800'}`}
                            >
                              {m}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <Field label="Overnight" htmlFor={`${day.key}-acc`}>
                      <input id={`${day.key}-acc`} maxLength={120} value={day.accommodation} onChange={(e) => update(day.key, { accommodation: e.target.value })} placeholder="e.g. Teahouse in Phakding" className="field" />
                    </Field>
                    <Field label="Distance" htmlFor={`${day.key}-dist`}>
                      <input id={`${day.key}-dist`} maxLength={60} value={day.distance} onChange={(e) => update(day.key, { distance: e.target.value })} placeholder="e.g. 8 km · 3–4 hours" className="field" />
                    </Field>
                    <Field label="Highest point" htmlFor={`${day.key}-elev`}>
                      <input id={`${day.key}-elev`} maxLength={60} value={day.elevation} onChange={(e) => update(day.key, { elevation: e.target.value })} placeholder="e.g. 2,610 m" className="field" />
                    </Field>
                  </div>
                )}
              </li>
            );
          })}
          <li className="relative flex flex-wrap gap-2 pl-0">
            <button type="button" onClick={addDay} className="btn btn-light btn-sm">
              <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> Add day {days.length + 1}
            </button>
            {duration && days.length < duration && (
              <button type="button" onClick={fillToDuration} className="btn btn-light btn-sm">
                Add remaining {duration - days.length} days
              </button>
            )}
          </li>
        </ol>
      )}
    </form>
  );
}
