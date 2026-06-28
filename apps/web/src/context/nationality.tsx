'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type VisitorType = 'nepali' | 'international';

const TYPE_KEY    = 'yatra_visitor_type';
const COUNTRY_KEY = 'yatra_country';

interface NationalityCtx {
  hydrated:     boolean;
  visitorType:  VisitorType | null;  // null = not yet chosen
  countryName:  string;              // e.g. "India", "United States" — set for international
  setNationality: (type: VisitorType, country?: string) => void;
  reset: () => void;
}

const Ctx = createContext<NationalityCtx>({
  hydrated:       false,
  visitorType:    null,
  countryName:    '',
  setNationality: () => {},
  reset:          () => {},
});

interface NationalityProviderProps {
  children: ReactNode;
  initialVisitorType?: string;
  initialCountryName?: string;
}

export function NationalityProvider({
  children,
  initialVisitorType,
  initialCountryName,
}: NationalityProviderProps) {
  const [visitorType, setVisitorTypeState] = useState<VisitorType | null>(
    (initialVisitorType === 'nepali' || initialVisitorType === 'international')
      ? initialVisitorType as VisitorType
      : null
  );
  const [countryName, setCountryNameState] = useState(initialCountryName ?? '');
  const [hydrated, setHydrated] = useState(!!initialVisitorType);

  useEffect(() => {
    if (!visitorType) {
      const getCookie = (name: string) => {
        const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
        return match ? decodeURIComponent(match[2]) : null;
      };

      const t = getCookie(TYPE_KEY) as VisitorType | null;
      if (t === 'nepali' || t === 'international') {
        setVisitorTypeState(t);
        if (t === 'international') {
          setCountryNameState(getCookie(COUNTRY_KEY) ?? '');
        }
      }
    }
    setHydrated(true);
  }, [visitorType]);

  function setNationality(type: VisitorType, country = '') {
    setVisitorTypeState(type);
    setCountryNameState(country);

    const maxAge = 365 * 24 * 60 * 60; // 1 year
    document.cookie = `${TYPE_KEY}=${type}; path=/; max-age=${maxAge}; SameSite=Lax`;
    if (type === 'international') {
      document.cookie = `${COUNTRY_KEY}=${encodeURIComponent(country)}; path=/; max-age=${maxAge}; SameSite=Lax`;
    } else {
      document.cookie = `${COUNTRY_KEY}=; path=/; max-age=0; SameSite=Lax`;
    }

    localStorage.setItem(TYPE_KEY, type);
    if (type === 'international') {
      localStorage.setItem(COUNTRY_KEY, country);
    } else {
      localStorage.removeItem(COUNTRY_KEY);
    }
  }

  function reset() {
    setVisitorTypeState(null);
    setCountryNameState('');

    document.cookie = `${TYPE_KEY}=; path=/; max-age=0; SameSite=Lax`;
    document.cookie = `${COUNTRY_KEY}=; path=/; max-age=0; SameSite=Lax`;

    localStorage.removeItem(TYPE_KEY);
    localStorage.removeItem(COUNTRY_KEY);
  }

  return (
    <Ctx.Provider value={{ hydrated, visitorType, countryName, setNationality, reset }}>
      {children}
    </Ctx.Provider>
  );
}

export function useNationality() {
  return useContext(Ctx);
}

// ── Convenience alias so old code that imported `nationality` still works ──
// (booking-widget reads `nationality` — keep backward compat)
export function useNationalityCompat() {
  const { visitorType, countryName, setNationality, reset } = useNationality();
  return {
    nationality:    visitorType,
    countryName,
    setNationality: (n: VisitorType) => setNationality(n),
    reset,
  };
}
