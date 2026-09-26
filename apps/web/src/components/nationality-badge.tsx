'use client';

import { useNationality } from '@/context/nationality';

/** Shows the visitor's pricing mode and lets them switch it. */
export default function NationalityBadge({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { hydrated, visitorType, countryName, reset } = useNationality();

  // Render a same-size placeholder until the cookie is read, so nothing shifts.
  if (!hydrated || visitorType === null) {
    return <span className="inline-block h-6 w-28" aria-hidden="true" />;
  }

  const isNepali = visitorType === 'nepali';
  const label = isNepali ? 'Nepali · NPR' : `${countryName || 'International'} · USD`;
  const color =
    tone === 'light'
      ? 'text-white/80 hover:text-white border-white/20 hover:border-white/50'
      : 'text-navy-800/70 hover:text-navy-800 border-navy-800/15 hover:border-brand-500';

  return (
    <button
      type="button"
      onClick={reset}
      title="Change visitor type and currency"
      className={`inline-flex h-6 items-center gap-1.5 border px-2.5 text-[11px] font-semibold transition-colors ${color}`}
    >
      <svg className="h-3.5 w-3.5 text-brand-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
      </svg>
      <span className="max-w-[140px] truncate">{label}</span>
      <span className="opacity-60">· Change</span>
    </button>
  );
}
