'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type VisitorType = 'nepali' | 'international';

export const VISITOR_COOKIE = 'yatra_visitor_type';
const COUNTRY_COOKIE = 'yatra_country';
const ONE_YEAR = 365 * 24 * 60 * 60;

/** 0 = closed, 1 = choose visitor type, 2 = international details. */
export type ChooserStep = 0 | 1 | 2;

interface NationalityCtx {
  hydrated: boolean;
  visitorType: VisitorType | null; // null = not chosen yet
  countryName: string;             // set for international visitors, e.g. "Germany"
  setNationality: (type: VisitorType, country?: string) => void;
  reset: () => void;
  /** The pricing dialog, opened on demand (e.g. from the booking widget). */
  chooserStep: ChooserStep;
  openChooser: (step?: 1 | 2) => void;
  closeChooser: () => void;
}

const Ctx = createContext<NationalityCtx>({
  hydrated: false,
  visitorType: null,
  countryName: '',
  setNationality: () => {},
  reset: () => {},
  chooserStep: 0,
  openChooser: () => {},
  closeChooser: () => {},
});

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string, maxAge: number) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

/** Mirrors the choice onto <html data-visitor> so CSS shows the right prices instantly. */
function flagDocument(type: VisitorType | null) {
  document.documentElement.dataset.visitor = type ?? 'unset';
}

/**
 * Visitor type (Nepali vs international) drives dual pricing. It lives in a
 * cookie that is read in the browser only, which keeps every public page
 * statically renderable; an inline script in the root layout applies it to
 * <html> before first paint so prices never flash the wrong currency.
 */
export function NationalityProvider({ children }: { children: ReactNode }) {
  const [visitorType, setVisitorType] = useState<VisitorType | null>(null);
  const [countryName, setCountryName] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [chooserStep, setChooserStep] = useState<ChooserStep>(0);

  useEffect(() => {
    const type = readCookie(VISITOR_COOKIE);
    if (type === 'nepali' || type === 'international') {
      setVisitorType(type);
      setCountryName(type === 'international' ? readCookie(COUNTRY_COOKIE) ?? '' : '');
      flagDocument(type);
    }
    setHydrated(true);
  }, []);

  const setNationality = useCallback((type: VisitorType, country = '') => {
    setVisitorType(type);
    setCountryName(type === 'international' ? country : '');
    writeCookie(VISITOR_COOKIE, type, ONE_YEAR);
    if (type === 'international') writeCookie(COUNTRY_COOKIE, country, ONE_YEAR);
    else writeCookie(COUNTRY_COOKIE, '', 0);
    flagDocument(type);
    setChooserStep(0);
  }, []);

  /** Clears the choice and reopens the chooser ("Change" links). */
  const reset = useCallback(() => {
    setVisitorType(null);
    setCountryName('');
    writeCookie(VISITOR_COOKIE, '', 0);
    writeCookie(COUNTRY_COOKIE, '', 0);
    flagDocument(null);
    setChooserStep(1);
  }, []);

  const openChooser = useCallback((step: 1 | 2 = 1) => setChooserStep(step), []);
  const closeChooser = useCallback(() => setChooserStep(0), []);

  const value = useMemo(
    () => ({ hydrated, visitorType, countryName, setNationality, reset, chooserStep, openChooser, closeChooser }),
    [hydrated, visitorType, countryName, setNationality, reset, chooserStep, openChooser, closeChooser],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNationality() {
  return useContext(Ctx);
}
