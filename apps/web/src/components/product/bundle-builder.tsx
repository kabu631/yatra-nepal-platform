'use client';

import { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Fragment, useEffect, useState } from 'react';
import { useNationality } from '@/context/nationality';
import { formatShortDate } from '@/lib/format';
import SmartImage from '../ui/smart-image';
import Price from '../ui/price';

export interface BundleEntry {
  id: string;
  slug: string;
  title: string;
  categoryLabel: string;
  image: { src: string | StaticImageData; alt: string; fallback: StaticImageData };
  local: number;
  localCurrency: string;
  foreign: number | null;
  unit: string;
  reason: string;
  nextDate: string | null;
}

interface Props {
  base: BundleEntry;
  items: BundleEntry[];
  heading: string;
}

/**
 * "Frequently booked together": the trip plus ready-to-book add-ons, each
 * ticked by default. The total updates live and "Book together" opens checkout
 * with the ticked add-ons pre-selected — one booking, one payment.
 */
export default function BundleBuilder({ base, items, heading }: Props) {
  const router = useRouter();
  const { visitorType, openChooser } = useNationality();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(items.map((i) => i.id)));

  // A combo link (/catalog/x?with=a,b) pre-ticks exactly those add-ons.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('with');
    if (!wanted) return;
    const ids = new Set(wanted.split(',').filter((id) => items.some((i) => i.id === id)));
    if (ids.size) setSelected(ids);
  }, [items]);

  const international = visitorType === 'international';

  /** Why an add-on can't join this booking, if it can't. */
  function blockedReason(item: BundleEntry): string | null {
    if (international && item.foreign === null) return 'Visitor price on request';
    if (!international && item.localCurrency !== base.localCurrency) return `Priced in ${item.localCurrency}`;
    return null;
  }

  const active = items.filter((i) => selected.has(i.id) && !blockedReason(i));
  const chosen = [base, ...active];

  const totals = {
    local: chosen.reduce((sum, i) => sum + i.local, 0),
    foreign: chosen.every((i) => i.foreign !== null) ? chosen.reduce((sum, i) => sum + (i.foreign ?? 0), 0) : null,
  };

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function bookTogether() {
    if (visitorType === null) {
      openChooser(1); // prices differ for nationals and visitors — ask first
      return;
    }
    const params = new URLSearchParams({ slug: base.slug });
    if (active.length) params.set('addons', active.map((i) => i.id).join(','));
    if (international) params.set('nat', 'international');
    router.push(`/bookings/new?${params.toString()}`);
  }

  const baseBlocked = international && base.foreign === null;

  return (
    <section id="bundle" aria-labelledby="bundle-heading" className="scroll-mt-32 border border-sand-200 bg-white">
      <div className="border-b border-sand-100 px-5 py-5 sm:px-7">
        <p className="eyebrow">One checkout</p>
        <h2 id="bundle-heading" className="mt-3 text-2xl font-extrabold text-navy-800 sm:text-3xl">{heading}</h2>
      </div>

      {/* Picture row: this trip + add-ons */}
      <div className="flex items-center gap-2 px-5 pt-6 sm:gap-3 sm:px-7" aria-hidden="true">
        {[base, ...items].map((entry, i) => {
          const on = i === 0 || (selected.has(entry.id) && !blockedReason(entry));
          return (
            <Fragment key={entry.id}>
              {i > 0 && <span className={`shrink-0 text-xl font-light sm:text-2xl ${on ? 'text-brand-500' : 'text-sand-300'}`}>+</span>}
              <div className={`relative aspect-[4/3] min-w-0 max-w-40 flex-1 overflow-hidden bg-navy-800 transition-all duration-300 ${on ? '' : 'opacity-35 grayscale'}`}>
                <SmartImage src={entry.image.src} fallback={entry.image.fallback} alt="" fill sizes="160px" className="object-cover" />
              </div>
            </Fragment>
          );
        })}
      </div>

      {/* Line items */}
      <ul className="mt-5 divide-y divide-sand-100 border-t border-sand-100">
        <li className="flex items-start gap-4 px-5 py-4 sm:px-7">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-navy-800 text-white" aria-hidden="true">
            <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2}><path d="M2.5 6.5l2.5 2.5 4.5-6" /></svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">This trip</p>
            <p className="text-sm font-bold text-navy-800">{base.title}</p>
          </div>
          <p className="shrink-0 text-sm font-extrabold text-navy-800">
            <Price local={base.local} localCurrency={base.localCurrency} foreign={base.foreign} />
          </p>
        </li>
        {items.map((item) => {
          const blocked = blockedReason(item);
          const checked = selected.has(item.id) && !blocked;
          return (
            <li key={item.id} className={`flex items-start gap-4 px-5 py-4 transition-colors sm:px-7 ${checked ? 'bg-brand-50/40' : ''}`}>
              <input
                type="checkbox"
                id={`addon-${item.id}`}
                checked={checked}
                disabled={!!blocked}
                onChange={() => toggle(item.id)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-brand-500 disabled:cursor-not-allowed"
              />
              <label htmlFor={`addon-${item.id}`} className={`min-w-0 flex-1 ${blocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
                <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">{item.reason}</span>
                <span className="block text-sm font-bold text-navy-800">{item.title}</span>
                <span className="mt-0.5 block text-xs text-navy-800/50">
                  {item.categoryLabel}
                  {item.nextDate ? ` · from ${formatShortDate(item.nextDate)}` : ''}
                  {blocked ? ` · ${blocked}` : ''}
                </span>
              </label>
              <div className="shrink-0 text-right">
                <p className="text-sm font-extrabold text-navy-800">
                  <Price local={item.local} localCurrency={item.localCurrency} foreign={item.foreign} />
                </p>
                <Link href={`/catalog/${item.slug}`} className="text-[11px] font-bold text-navy-800/50 hover:text-brand-600">
                  Details
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Total + CTA */}
      <div className="flex flex-col gap-4 border-t border-sand-200 bg-sand-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/50">
            {chosen.length} item{chosen.length === 1 ? '' : 's'} · per traveller, from
          </p>
          <p className="text-3xl font-extrabold tracking-tight text-navy-800">
            <Price local={totals.local} localCurrency={base.localCurrency} foreign={totals.foreign} />
          </p>
          <p className="text-xs text-navy-800/50">Choose dates for each add-on at checkout.</p>
        </div>
        <button type="button" onClick={bookTogether} disabled={baseBlocked} className="btn btn-primary">
          {active.length ? `Book ${chosen.length} together` : 'Book this trip'}
          <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M4 10h12m-5-5l5 5-5 5" />
          </svg>
        </button>
      </div>
      {baseBlocked && (
        <p className="border-t border-sand-200 px-5 py-3 text-xs font-semibold text-brand-700 sm:px-7">
          Visitor pricing isn&apos;t set for this trip yet — contact us and we&apos;ll quote it for you.
        </p>
      )}
    </section>
  );
}
