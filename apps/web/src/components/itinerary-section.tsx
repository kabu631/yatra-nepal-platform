'use client';

import { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface ItineraryDay {
  id: string;
  dayNumber: number;
  title: string;
  description: string;
  meals: string[];
  accommodation: string | null;
  distance: string | null;
  elevation: string | null;
}

const MEAL_ICON: Record<string, string> = {
  Breakfast: 'ðŸ³',
  Lunch: 'ðŸ±',
  Dinner: 'ðŸ½ï¸',
};

export default function ItinerarySection({ packageId }: { packageId: string }) {
  const [days, setDays]         = useState<ItineraryDay[]>([]);
  const [loading, setLoading]   = useState(true);
  const [openDay, setOpenDay]   = useState<number | null>(1);

  useEffect(() => {
    fetch(`${API_BASE}/itinerary/${packageId}`)
      .then((r) => r.json())
      .then((d) => { setDays(Array.isArray(d) ? d : []); })
      .finally(() => setLoading(false));
  }, [packageId]);

  if (loading) return (
    <div className="flex justify-center py-8">
      <div className="w-6 h-6 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );

  if (days.length === 0) return null;

  return (
    <section>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Day-by-Day Itinerary</h2>
      <div className="space-y-2">
        {days.map((day) => {
          const isOpen = openDay === day.dayNumber;
          return (
            <div key={day.id} className="border border-gray-200 rounded-none overflow-hidden">
              <button
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
                onClick={() => setOpenDay(isOpen ? null : day.dayNumber)}
              >
                <div className="flex items-center gap-3">
                  <span className="flex-shrink-0 w-8 h-8 rounded-none bg-[#FF5B00] text-white text-xs font-bold flex items-center justify-center">
                    {day.dayNumber}
                  </span>
                  <span className="font-semibold text-gray-900">{day.title}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-400 flex-shrink-0">
                  {day.distance && <span>{day.distance}</span>}
                  {day.elevation && <span>{day.elevation}</span>}
                  <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>â–¼</span>
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-1 border-t border-gray-100 bg-white">
                  <p className="text-gray-700 leading-relaxed">{day.description}</p>

                  <div className="mt-4 flex flex-wrap gap-4 text-sm">
                    {day.meals.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Meals</p>
                        <div className="flex gap-2">
                          {day.meals.map((m) => (
                            <span key={m} className="flex items-center gap-1 bg-orange-50 text-orange-700 px-2 py-0.5 rounded-none text-xs font-medium">
                              {MEAL_ICON[m] ?? 'ðŸ´'} {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {day.accommodation && (
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Stay</p>
                        <span className="flex items-center gap-1 text-gray-700 text-xs">
                          ðŸ  {day.accommodation}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}