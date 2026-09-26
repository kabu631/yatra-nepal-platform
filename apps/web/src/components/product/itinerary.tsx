import type { ItineraryDay } from '@/lib/api';

/**
 * Day-by-day plan as native <details> accordions: no JavaScript, and every day's
 * text is in the HTML for search engines.
 */
export default function Itinerary({ days }: { days: ItineraryDay[] }) {
  if (days.length === 0) return null;
  return (
    <section id="itinerary" aria-labelledby="itinerary-heading" className="scroll-mt-32">
      <p className="eyebrow">Day by day</p>
      <h2 id="itinerary-heading" className="mt-3 text-2xl font-extrabold text-navy-800 sm:text-3xl">The itinerary</h2>

      <ol className="relative mt-8 space-y-3 before:absolute before:bottom-6 before:left-[1.1rem] before:top-6 before:w-px before:bg-sand-300">
        {days.map((day, i) => (
          <li key={day.id} className="relative">
            <details className="group border border-sand-200 bg-white open:shadow-card" open={i === 0}>
              <summary className="flex items-start gap-4 p-4 sm:p-5">
                <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center bg-navy-800 text-xs font-extrabold text-white group-open:bg-brand-500">
                  {day.dayNumber}
                </span>
                <span className="min-w-0 flex-1 pt-1.5">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">Day {day.dayNumber}</span>
                  <span className="mt-0.5 block text-base font-bold text-navy-800">{day.title}</span>
                  {(day.distance || day.elevation) && (
                    <span className="mt-1 flex flex-wrap gap-x-4 text-xs font-semibold text-navy-800/55">
                      {day.distance && <span>{day.distance}</span>}
                      {day.elevation && <span>{day.elevation}</span>}
                    </span>
                  )}
                </span>
                <span className="mt-2 text-lg leading-none text-brand-500 transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <div className="border-t border-sand-100 px-4 pb-5 pt-4 sm:pl-[4.75rem] sm:pr-6">
                <p className="whitespace-pre-line text-sm leading-relaxed text-navy-800/70">{day.description}</p>
                {(day.meals.length > 0 || day.accommodation) && (
                  <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-xs">
                    {day.meals.length > 0 && (
                      <div>
                        <dt className="font-extrabold uppercase tracking-[0.14em] text-navy-800/45">Meals</dt>
                        <dd className="mt-1 font-semibold text-navy-800">{day.meals.join(' · ')}</dd>
                      </div>
                    )}
                    {day.accommodation && (
                      <div>
                        <dt className="font-extrabold uppercase tracking-[0.14em] text-navy-800/45">Overnight</dt>
                        <dd className="mt-1 font-semibold text-navy-800">{day.accommodation}</dd>
                      </div>
                    )}
                  </dl>
                )}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
