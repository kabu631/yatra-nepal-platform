import Link from 'next/link';
import type { DepartureSummary } from '@/lib/api';
import { availableSlots, formatDate } from '@/lib/format';
import Price from '../ui/price';

interface Props {
  slug: string;
  departures: DepartureSummary[];
  base: { priceAmount: number; priceCurrency: string; foreignPriceAmount: number | null };
  unit: string;
}

/** Upcoming departures with live availability; each row books that date. */
export default function Departures({ slug, departures, base, unit }: Props) {
  if (departures.length === 0) return null;
  return (
    <section id="dates" aria-labelledby="dates-heading" className="scroll-mt-32">
      <p className="eyebrow">Availability</p>
      <h2 id="dates-heading" className="mt-3 text-2xl font-extrabold text-navy-800 sm:text-3xl">Upcoming departures</h2>

      <ul className="mt-6 divide-y divide-sand-100 border border-sand-200 bg-white">
        {departures.map((dep) => {
          const left = availableSlots(dep.totalSlots, dep.bookedSlots);
          const pct = dep.totalSlots > 0 ? Math.round((dep.bookedSlots / dep.totalSlots) * 100) : 100;
          const local = dep.priceAmount ?? base.priceAmount;
          const currency = dep.priceAmount != null ? dep.priceCurrency : base.priceCurrency;
          const foreign = dep.foreignPriceAmount ?? base.foreignPriceAmount;
          const sameDay = dep.startDate.slice(0, 10) === dep.endDate.slice(0, 10);
          return (
            <li key={dep.id} className="grid gap-4 p-4 sm:grid-cols-[1fr_10rem_auto] sm:items-center sm:gap-6 sm:p-5">
              <div>
                <p className="text-sm font-bold text-navy-800">
                  {formatDate(dep.startDate)}
                  {!sameDay && <span className="text-navy-800/50"> → {formatDate(dep.endDate)}</span>}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="h-1.5 w-28 overflow-hidden bg-sand-200" aria-hidden="true">
                    <span className={`block h-full ${left === 0 ? 'bg-navy-800/40' : left <= 3 ? 'bg-brand-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                  </span>
                  <span className={`text-xs font-bold ${left === 0 ? 'text-navy-800/45' : left <= 3 ? 'text-brand-600' : 'text-emerald-700'}`}>
                    {left === 0 ? 'Fully booked' : left <= 3 ? `Only ${left} left` : `${left} places left`}
                  </span>
                </div>
              </div>
              <p className="text-lg font-extrabold text-navy-800">
                <Price local={local} localCurrency={currency} foreign={foreign} />
                <span className="block text-[11px] font-semibold text-navy-800/45">{unit}</span>
              </p>
              {left > 0 ? (
                <Link href={`/bookings/new?slug=${encodeURIComponent(slug)}&departure=${dep.id}`} className="btn btn-dark !px-5 !py-3">
                  Book date
                </Link>
              ) : (
                <span className="btn cursor-not-allowed border border-sand-200 !px-5 !py-3 text-navy-800/40">Sold out</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
