'use client';

import Link from 'next/link';

export default function OfflinePage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 py-16 bg-[#F5F7FA]">
      <div className="w-20 h-20 bg-[#19284D] text-[#FF5B00] flex items-center justify-center rounded-none mb-6 shadow-xl border border-slate-200">
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m-12.728 0a9 9 0 010-12.728m12.728 0L5.636 18.364" />
        </svg>
      </div>

      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-3 border border-[#FF5B00]/20">
        Himalayan Offline Mode
      </div>

      <h1 className="text-3xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight mb-3">
        You Are Currently Offline
      </h1>

      <p className="max-w-md text-sm sm:text-base text-slate-600 mb-8 leading-relaxed">
        It looks like you&apos;ve lost cellular connection in the mountains. Check your connection or retry once signal is restored.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={() => typeof window !== 'undefined' && window.location.reload()}
          className="bg-[#FF5B00] hover:bg-[#e05000] text-white font-extrabold text-xs px-6 py-3.5 rounded-none shadow-md transition-all uppercase tracking-wider cursor-pointer"
        >
          Retry Connection
        </button>

        <Link
          href="/"
          className="bg-[#19284D] hover:bg-slate-800 text-white font-extrabold text-xs px-6 py-3.5 rounded-none transition-all uppercase tracking-wider"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
}
