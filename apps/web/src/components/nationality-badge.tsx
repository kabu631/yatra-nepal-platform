'use client';

import { useNationality } from '@/context/nationality';

export default function NationalityBadge() {
  const { visitorType, countryName, reset } = useNationality();

  if (visitorType === null) return null;

  const isNepali = visitorType === 'nepali';
  const label    = isNepali ? 'Nepali · NPR' : `${countryName || 'International'} · USD`;
  const flag     = isNepali ? '🇳🇵' : '🌍';

  return (
    <button
      suppressHydrationWarning
      onClick={reset}
      title="Click to change your visitor type"
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-none border border-gray-200 hover:border-[#FF5B00]/50 text-xs font-semibold text-gray-700 hover:text-[#e05000] transition-colors bg-white/80 backdrop-blur-sm shrink-0"
    >
      <span>{flag}</span>
      <span className="hidden sm:inline max-w-[120px] truncate">{label}</span>
      <span className="text-gray-300 hidden sm:inline">|</span>
      <span className="hidden sm:inline text-gray-400 font-normal">Change</span>
    </button>
  );
}