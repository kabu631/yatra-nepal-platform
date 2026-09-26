'use client';

import { useEffect, useRef, useState } from 'react';
import { useNationality } from '@/context/nationality';
import { CONSENT_EVENT, readConsent } from '@/lib/consent';

// Nepal's major tourist source markets, grouped by region.
const COUNTRY_GROUPS = [
  { group: 'South Asia', countries: ['India', 'Bangladesh', 'Sri Lanka', 'Pakistan', 'Bhutan', 'Maldives', 'Afghanistan'] },
  { group: 'East Asia', countries: ['China', 'Japan', 'South Korea', 'Taiwan', 'Hong Kong'] },
  { group: 'Southeast Asia', countries: ['Thailand', 'Malaysia', 'Vietnam', 'Indonesia', 'Singapore', 'Philippines', 'Myanmar', 'Cambodia'] },
  {
    group: 'Europe',
    countries: [
      'United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Austria', 'Spain', 'Italy', 'Poland',
      'Czech Republic', 'Belgium', 'Sweden', 'Norway', 'Denmark', 'Finland', 'Russia', 'Portugal', 'Greece',
      'Hungary', 'Romania', 'Ukraine', 'Ireland',
    ],
  },
  { group: 'North America', countries: ['United States', 'Canada', 'Mexico'] },
  { group: 'South America', countries: ['Brazil', 'Argentina', 'Colombia', 'Chile', 'Peru'] },
  { group: 'Oceania', countries: ['Australia', 'New Zealand'] },
  { group: 'Middle East', countries: ['Israel', 'United Arab Emirates', 'Saudi Arabia', 'Turkey', 'Iran', 'Jordan', 'Kuwait', 'Qatar'] },
  { group: 'Africa', countries: ['South Africa', 'Egypt', 'Kenya', 'Morocco', 'Nigeria', 'Ethiopia'] },
];

const DISMISS_KEY = 'yatra_pricing_prompt_dismissed';

function readDismissed() {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function PricingChoices({ onNepali, onInternational, compact = false }: { onNepali: () => void; onInternational: () => void; compact?: boolean }) {
  const base = `group flex flex-col items-start border text-left transition-all duration-300 hover:-translate-y-0.5 ${
    compact ? 'gap-1 p-4' : 'gap-2 p-5'
  }`;
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={onNepali} className={`${base} border-sand-300 bg-white hover:border-brand-500 hover:shadow-card`}>
        <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-500">NPR</span>
        <span className="text-sm font-extrabold text-navy-800">Nepali national</span>
        {!compact && <span className="text-xs leading-relaxed text-navy-800/55">Local rates in Nepali rupees</span>}
      </button>
      <button type="button" onClick={onInternational} className={`${base} border-navy-800 bg-navy-800 text-white hover:bg-navy-950 hover:shadow-card`}>
        <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-400">USD</span>
        <span className="text-sm font-extrabold">International visitor</span>
        {!compact && <span className="text-xs leading-relaxed text-white/60">Visitor rates in US dollars, permits included</span>}
      </button>
    </div>
  );
}

/**
 * Nepal sets separate prices for its nationals and for foreign visitors, so we
 * ask once. First visits get a small, dismissible prompt (never a page-blocking
 * interstitial); the full dialog opens when the visitor picks "International"
 * or when a booking needs the answer.
 */
export default function NationalityModal() {
  const { hydrated, visitorType, setNationality, chooserStep, openChooser, closeChooser } = useNationality();
  const [promptVisible, setPromptVisible] = useState(false);
  const [country, setCountry] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);

  // Show the gentle prompt once per session — after the cookie notice is answered,
  // so the two never stack on top of each other.
  useEffect(() => {
    if (!hydrated || visitorType !== null || readDismissed()) return;
    let timer: number | undefined;
    const schedule = () => {
      timer = window.setTimeout(() => setPromptVisible(true), 1400);
    };
    if (readConsent()) schedule();
    else window.addEventListener(CONSENT_EVENT, schedule, { once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CONSENT_EVENT, schedule);
    };
  }, [hydrated, visitorType]);

  useEffect(() => {
    if (visitorType !== null) setPromptVisible(false);
  }, [visitorType]);

  // Dialog: focus it, close on Escape, lock background scroll.
  useEffect(() => {
    if (chooserStep === 0) return;
    setPromptVisible(false);
    dialogRef.current?.querySelector<HTMLElement>('button, select')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeChooser();
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [chooserStep, closeChooser]);

  function dismissPrompt() {
    setPromptVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* storage unavailable — the prompt just returns next visit */
    }
  }

  function confirmInternational() {
    if (!country) return setError('Please select your country of nationality.');
    if (!agreed) return setError('Please confirm you have read the notice.');
    setNationality('international', country);
    setCountry('');
    setAgreed(false);
    setError('');
  }

  if (!hydrated) return null;

  return (
    <>
      {/* First-visit prompt: small, non-blocking, dismissible */}
      {promptVisible && chooserStep === 0 && visitorType === null && (
        <aside
          aria-label="Choose your pricing"
          className="fixed inset-x-3 bottom-3 z-40 animate-fade-up border border-sand-200 bg-white/97 p-5 shadow-lift backdrop-blur sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[25rem]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Namaste</p>
              <p className="mt-2 text-base font-extrabold leading-snug text-navy-800">Which prices should we show you?</p>
              <p className="mt-1 text-xs leading-relaxed text-navy-800/60">
                Nepal sets separate rates for its nationals and for visitors.
              </p>
            </div>
            <button type="button" onClick={dismissPrompt} aria-label="Decide later" className="-mr-1 -mt-1 p-1 text-navy-800/40 hover:text-navy-800">
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>
          <div className="mt-4">
            <PricingChoices compact onNepali={() => setNationality('nepali')} onInternational={() => openChooser(2)} />
          </div>
        </aside>
      )}

      {/* Dialog */}
      {chooserStep > 0 && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <button type="button" aria-label="Close" onClick={closeChooser} className="absolute inset-0 animate-fade-in bg-navy-950/70 backdrop-blur-sm" />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pricing-dialog-title"
            className="relative max-h-[92dvh] w-full max-w-lg animate-fade-up overflow-y-auto bg-sand-50 shadow-lift"
          >
            <div className="h-1 bg-gradient-to-r from-brand-500 via-brand-400 to-navy-800" aria-hidden="true" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">{chooserStep === 1 ? 'Pricing' : 'International visitor'}</p>
                  <h2 id="pricing-dialog-title" className="mt-3 text-2xl font-extrabold leading-tight text-navy-800">
                    {chooserStep === 1 ? (
                      <>Where are you <span className="serif-accent text-brand-500">travelling</span> from?</>
                    ) : (
                      <>Your <span className="serif-accent text-brand-500">nationality</span></>
                    )}
                  </h2>
                </div>
                <button type="button" onClick={closeChooser} aria-label="Close" className="-mr-2 -mt-2 p-2 text-navy-800/40 hover:text-navy-800">
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>

              {chooserStep === 1 ? (
                <>
                  <p className="mt-3 text-sm leading-relaxed text-navy-800/65">
                    The Government of Nepal sets separate prices for Nepali nationals and foreign visitors. Choose one so
                    every price you see is the one you&apos;ll pay. You can change it any time.
                  </p>
                  <div className="mt-6">
                    <PricingChoices onNepali={() => setNationality('nepali')} onInternational={() => openChooser(2)} />
                  </div>
                </>
              ) : (
                <>
                  <label htmlFor="nationality-country" className="field-label mt-6">Country of passport</label>
                  <select
                    id="nationality-country"
                    value={country}
                    onChange={(e) => {
                      setCountry(e.target.value);
                      setError('');
                    }}
                    className="field cursor-pointer"
                  >
                    <option value="">Select your country…</option>
                    {COUNTRY_GROUPS.map(({ group, countries }) => (
                      <optgroup key={group} label={group}>
                        {countries.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </optgroup>
                    ))}
                    <optgroup label="Other">
                      <option value="Other">Other (not listed)</option>
                    </optgroup>
                  </select>

                  <details className="group mt-5 border border-sand-200 bg-white">
                    <summary className="flex items-center justify-between px-4 py-3 text-sm font-bold text-navy-800">
                      Travel rules for foreign visitors
                      <span className="text-brand-500 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                    </summary>
                    <ul className="space-y-2.5 border-t border-sand-100 px-4 py-4 text-xs leading-relaxed text-navy-800/70">
                      <li><strong className="text-navy-800">Permits:</strong> trekking, mountaineering and restricted areas need permits (TIMS, national park entry, restricted-area permits). Fees are set by the Government of Nepal.</li>
                      <li><strong className="text-navy-800">Dual pricing:</strong> foreign visitors are quoted in USD. Actual park and permit fees can vary by nationality.</li>
                      <li><strong className="text-navy-800">Insurance:</strong> cover for high-altitude trekking and helicopter evacuation is strongly recommended, and required for some treks.</li>
                      <li><strong className="text-navy-800">Visa:</strong> most nationalities can get a visa on arrival at Tribhuvan International Airport, or apply online.</li>
                    </ul>
                  </details>

                  <label className="mt-5 flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-navy-800/70">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => {
                        setAgreed(e.target.checked);
                        setError('');
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-500"
                    />
                    I hold a valid passport from the selected country and will arrange the permits and insurance my trip requires.
                  </label>

                  {error && <p className="mt-3 text-xs font-bold text-brand-600" role="alert">{error}</p>}

                  <div className="mt-6 flex gap-3">
                    <button type="button" onClick={() => openChooser(1)} className="btn btn-outline !px-4">
                      Back
                    </button>
                    <button type="button" onClick={confirmInternational} className="btn btn-primary flex-1">
                      Show prices in USD
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
