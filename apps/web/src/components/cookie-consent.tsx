'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { OPEN_CONSENT_EVENT, readConsent, saveConsent, type ConsentChoice } from '@/lib/consent';

/**
 * Cookie notice with a real choice. Essential cookies (staying signed in,
 * remembering your pricing choice) always apply; optional analytics cookies
 * are only used after "Accept all".
 */
export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState(false);

  useEffect(() => {
    // "Cookie settings" in the footer reopens the notice to change a choice.
    const reopen = () => {
      setDetails(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    if (readConsent()) return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
    // Let the page paint first — the notice should never compete with the hero.
    const timer = window.setTimeout(() => setOpen(true), 600);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
    };
  }, []);

  function choose(choice: ConsentChoice) {
    saveConsent(choice);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <section
      aria-label="Cookie preferences"
      className="fixed inset-x-3 bottom-3 z-[55] animate-fade-up border border-white/10 bg-navy-950/97 p-5 text-white shadow-lift backdrop-blur sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[27rem] sm:p-6"
    >
      <p className="eyebrow">Cookies</p>
      <p className="mt-3 text-sm leading-relaxed text-white/80">
        We use essential cookies to keep you signed in and remember your pricing choice. With your permission,
        we&apos;d also use analytics cookies to learn which trips travellers love.
      </p>

      {details && (
        <ul className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs leading-relaxed text-white/65">
          <li>
            <strong className="text-white">Essential — always on.</strong> Sign-in session, visitor pricing (NPR or
            USD), security.
          </li>
          <li>
            <strong className="text-white">Analytics — optional.</strong> Anonymous usage statistics (Google
            Analytics, IP anonymised) to improve the site. Never sold or used for ads. Changing your mind later
            takes effect on the next page load.
          </li>
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => choose('all')} className="btn btn-primary !px-5 !py-3">
          Accept all
        </button>
        <button type="button" onClick={() => choose('essential')} className="btn btn-ghost-light !px-5 !py-3">
          Essential only
        </button>
      </div>
      <div className="mt-4 flex gap-4 text-[11px] font-semibold text-white/55">
        <button type="button" onClick={() => setDetails((d) => !d)} className="underline-offset-2 hover:text-white hover:underline">
          {details ? 'Hide details' : 'What we use'}
        </button>
        <Link href="/cookie-policy" className="underline-offset-2 hover:text-white hover:underline">
          Cookie policy
        </Link>
      </div>
    </section>
  );
}
