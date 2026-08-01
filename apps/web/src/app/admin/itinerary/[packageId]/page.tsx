'use client';

import { useEffect, useState, use, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface ItineraryDay {
  id?: string;
  dayNumber: number;
  title: string;
  description: string;
  meals: string[];
  accommodation: string;
  distance: string;
  elevation: string;
}

const MEAL_OPTIONS = ['Breakfast', 'Lunch', 'Dinner'];

const emptyDay = (dayNumber: number): ItineraryDay => ({
  dayNumber,
  title: '',
  description: '',
  meals: [],
  accommodation: '',
  distance: '',
  elevation: '',
});

export default function ItineraryBuilderPage({ params }: { params: Promise<{ packageId: string }> }) {
  const { packageId } = use(params);
  const { token } = useAuth();

  const [days,    setDays]    = useState<ItineraryDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [saved,   setSaved]   = useState(false);
  const [error,   setError]   = useState('');
  const [editIdx, setEditIdx] = useState<number | null>(null);

  // Load existing itinerary
  useEffect(() => {
    fetch(`${API}/itinerary/${packageId}`)
      .then((r) => r.json())
      .then((d: any[]) => {
        setDays(
          (Array.isArray(d) ? d : []).map((day) => ({
            id:            day.id,
            dayNumber:     day.dayNumber,
            title:         day.title,
            description:   day.description,
            meals:         day.meals ?? [],
            accommodation: day.accommodation ?? '',
            distance:      day.distance ?? '',
            elevation:     day.elevation ?? '',
          })),
        );
      })
      .finally(() => setLoading(false));
  }, [packageId]);

  function addDay() {
    const nextNum = days.length > 0 ? Math.max(...days.map((d) => d.dayNumber)) + 1 : 1;
    setDays((prev) => [...prev, emptyDay(nextNum)]);
    setEditIdx(days.length); // open the new day for editing
  }

  function removeDay(idx: number) {
    setDays((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      // Re-number sequentially
      return next.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    });
    if (editIdx === idx) setEditIdx(null);
  }

  function updateDay(idx: number, patch: Partial<ItineraryDay>) {
    setDays((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  }

  function moveDay(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= days.length) return;
    setDays((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next.map((d, i) => ({ ...d, dayNumber: i + 1 }));
    });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch(`${API}/itinerary/admin/${packageId}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({
          days: days.map((d) => ({
            dayNumber:     d.dayNumber,
            title:         d.title,
            description:   d.description,
            meals:         d.meals,
            accommodation: d.accommodation || undefined,
            distance:      d.distance || undefined,
            elevation:     d.elevation || undefined,
          })),
        }),
      });
      if (!res.ok) { const e = await res.json(); throw new Error(e.message ?? 'Save failed'); }
      const saved = await res.json();
      setDays(
        saved.map((day: any) => ({
          id:            day.id,
          dayNumber:     day.dayNumber,
          title:         day.title,
          description:   day.description,
          meals:         day.meals ?? [],
          accommodation: day.accommodation ?? '',
          distance:      day.distance ?? '',
          elevation:     day.elevation ?? '',
        })),
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-none animate-spin" />
    </div>
  );

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/admin/tours" className="hover:text-red-600 transition-colors">Tours</Link>
            <span>/</span>
            <span>Itinerary Builder</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Itinerary Builder</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Package: <code className="font-mono text-xs bg-gray-100 px-1 py-0.5 rounded">{packageId}</code>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={addDay}
            className="bg-white border border-gray-300 hover:border-gray-400 text-gray-700 text-sm font-semibold px-4 py-2 rounded-none transition-colors"
          >
            + Add Day
          </button>
          <button
            type="submit"
            disabled={saving || days.length === 0}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2 rounded-none transition-colors"
          >
            {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Itinerary'}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}

      {days.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-none border border-dashed border-gray-300">
          <p className="text-gray-400 text-sm mb-3">No itinerary days yet.</p>
          <button type="button" onClick={addDay}
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-none">
            + Add First Day
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {days.map((day, idx) => {
            const isEditing = editIdx === idx;
            return (
              <div key={idx} className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
                {/* Day header row */}
                <div
                  className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setEditIdx(isEditing ? null : idx)}
                >
                  <span className="flex-shrink-0 w-8 h-8 rounded-none bg-red-600 text-white text-xs font-bold flex items-center justify-center">
                    {day.dayNumber}
                  </span>
                  <span className="flex-1 font-semibold text-gray-900 truncate">
                    {day.title || <span className="text-gray-400 font-normal">Untitled day</span>}
                  </span>
                  <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => moveDay(idx, -1)} disabled={idx === 0}
                      className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors" title="Move up">▲</button>
                    <button type="button" onClick={() => moveDay(idx, 1)} disabled={idx === days.length - 1}
                      className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 transition-colors" title="Move down">▼</button>
                    <button type="button" onClick={() => removeDay(idx)}
                      className="p-1.5 text-red-400 hover:text-red-600 transition-colors ml-1" title="Remove day">✕</button>
                  </div>
                  <span className={`text-gray-400 text-xs transition-transform ml-1 ${isEditing ? 'rotate-180' : ''}`}>▼</span>
                </div>

                {/* Expand: edit fields */}
                {isEditing && (
                  <div className="px-5 pb-6 pt-1 border-t border-gray-100 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Day Title *</label>
                        <input
                          required
                          value={day.title}
                          onChange={(e) => updateDay(idx, { title: e.target.value })}
                          placeholder="e.g. Fly to Lukla — Trek to Phakding"
                          className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Description *</label>
                        <textarea
                          required
                          rows={4}
                          value={day.description}
                          onChange={(e) => updateDay(idx, { description: e.target.value })}
                          placeholder="Describe the day's activities, scenery, and key moments…"
                          className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Meals included</label>
                        <div className="flex gap-3">
                          {MEAL_OPTIONS.map((m) => (
                            <label key={m} className="flex items-center gap-1.5 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={day.meals.includes(m)}
                                onChange={(e) =>
                                  updateDay(idx, {
                                    meals: e.target.checked
                                      ? [...day.meals, m]
                                      : day.meals.filter((x) => x !== m),
                                  })
                                }
                                className="accent-red-600 w-4 h-4"
                              />
                              {m}
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Accommodation</label>
                        <input
                          value={day.accommodation}
                          onChange={(e) => updateDay(idx, { accommodation: e.target.value })}
                          placeholder="e.g. Teahouse at Phakding"
                          className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Distance</label>
                        <input
                          value={day.distance}
                          onChange={(e) => updateDay(idx, { distance: e.target.value })}
                          placeholder="e.g. 8 km"
                          className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Max elevation</label>
                        <input
                          value={day.elevation}
                          onChange={(e) => updateDay(idx, { elevation: e.target.value })}
                          placeholder="e.g. 2610m"
                          className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </form>
  );
}
