import Link from 'next/link';
import type { ProductCard } from '@/lib/api';
import { availableSlots, formatShortDate, fromPrice } from '@/lib/format';
import { cityCode, parseRoute } from '@/lib/routes';
import Price from '../ui/price';

interface Props {
  product: ProductCard;
  kind: 'flight' | 'bus';
  operator: string;
  badge?: string;
}

/**
 * A flight or bus route: real route, date, duration, seats and price. Departure
 * times aren't stored yet, so we say so rather than invent them.
 */
export default function RouteResult({ product, kind, operator, badge }: Props) {
  const route = parseRoute(product.location) ?? { from: product.location, to: '' };
  const next = product.departures[0];
  const seats = next ? availableSlots(next.totalSlots, next.bookedSlots) : null;
  const price = fromPrice(product);
  const soldOut = seats === 0;

  return (
    <article className={`group grid gap-5 border bg-white p-5 transition-shadow sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8 sm:p-6 ${soldOut ? 'border-sand-200 opacity-70' : 'border-sand-200 hover:shadow-card'}`}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-sm font-extrabold text-navy-800">{operator}</p>
          {badge && <span className="bg-sand-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/60">{badge}</span>}
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div>
            <p className="text-2xl font-extrabold tracking-tight text-navy-800">{kind === 'flight' ? cityCode(route.from, product.location) : route.from}</p>
            {kind === 'flight' && <p className="text-xs text-navy-800/50">{route.from}</p>}
          </div>
          <div className="flex min-w-16 flex-1 flex-col items-center gap-1 px-2">
            <span className="text-[11px] font-bold text-navy-800/50">~{product.durationDays} h</span>
            <span className="relative block h-px w-full bg-sand-300">
              <span className="absolute -top-[3px] left-0 h-[7px] w-[7px] border border-navy-800 bg-white" />
              <span className="absolute -top-[3px] right-0 h-[7px] w-[7px] bg-brand-500" />
            </span>
            <span className="text-[11px] font-semibold text-navy-800/45">{kind === 'flight' ? 'Direct' : 'Tourist coach'}</span>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold tracking-tight text-navy-800">{kind === 'flight' ? cityCode(route.to, product.location) : route.to}</p>
            {kind === 'flight' && <p className="text-xs text-navy-800/50">{route.to}</p>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-navy-800/60">
          <span>{next ? <>Next service <strong className="text-navy-800">{formatShortDate(next.startDate)}</strong></> : 'Dates on request'}</span>
          {seats !== null && (
            <span className={soldOut ? 'font-bold text-navy-800/50' : seats <= 5 ? 'font-bold text-brand-600' : ''}>
              {soldOut ? 'Fully booked' : `${seats} seats left`}
            </span>
          )}
          <span>Exact time on your ticket</span>
        </div>

        {product.highlights.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {product.highlights.slice(0, 4).map((h) => (
              <li key={h} className="border border-sand-200 bg-sand-50 px-2 py-0.5 text-[11px] font-semibold text-navy-800/65">{h}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-sand-100 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">From</p>
          <p className="text-2xl font-extrabold tracking-tight text-navy-800">
            <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
          </p>
          <p className="text-[11px] text-navy-800/45">per seat</p>
        </div>
        {soldOut ? (
          <span className="btn cursor-not-allowed border border-sand-200 !px-5 !py-3 text-navy-800/40">Full</span>
        ) : (
          <Link href={`/catalog/${product.slug}`} className="btn btn-primary !px-5 !py-3">
            Select
          </Link>
        )}
      </div>
    </article>
  );
}
