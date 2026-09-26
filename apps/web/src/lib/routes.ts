/** Route helpers for flight and bus listings ("Kathmandu to Pokhara"). */

const AIRPORT_CODES: Record<string, string> = {
  kathmandu: 'KTM', pokhara: 'PKR', bhairahawa: 'BWA', bharatpur: 'BHR', lukla: 'LUA', jomsom: 'JMO',
  biratnagar: 'BIR', nepalgunj: 'KEP', dhangadhi: 'DHI', janakpur: 'JKR', simara: 'SIF', tumlingtar: 'TMI',
  doha: 'DOH', dubai: 'DXB', delhi: 'DEL', mumbai: 'BOM', bangkok: 'BKK', singapore: 'SIN',
  'kuala lumpur': 'KUL', 'hong kong': 'HKG', guangzhou: 'CAN', london: 'LHR', istanbul: 'IST',
};

// Destinations outside Nepal. A route is international if either end is one of these.
const INTERNATIONAL = new Set(['doha', 'dubai', 'delhi', 'mumbai', 'bangkok', 'singapore', 'kuala lumpur', 'hong kong', 'guangzhou', 'london', 'istanbul', 'kolkata', 'varanasi', 'lhasa', 'paro', 'dhaka']);

export interface Route {
  from: string;
  to: string;
}

export function parseRoute(location: string): Route | null {
  const m = /^(.*?)\s+to\s+(.*)$/i.exec(location.trim());
  if (!m) return null;
  const clean = (s: string) => s.replace(/\(.*?\)/g, '').replace(/,.*$/, '').trim();
  return { from: clean(m[1]), to: clean(m[2]) };
}

/** IATA-style code for a city, falling back to a code in the location text or the first letters. */
export function cityCode(city: string, location = ''): string {
  const known = AIRPORT_CODES[city.toLowerCase()];
  if (known) return known;
  const inText = /\(([A-Z]{3})\)/.exec(location);
  return inText ? inText[1] : city.slice(0, 3).toUpperCase();
}

export function isInternationalRoute(route: Route | null): boolean {
  if (!route) return false;
  return INTERNATIONAL.has(route.from.toLowerCase()) || INTERNATIONAL.has(route.to.toLowerCase());
}

/** "Yeti Airlines" from "Kathmandu – Pokhara (Yeti Airlines)". */
export function airlineFromTitle(title: string): string | null {
  const m = /\(([^)]+)\)\s*$/.exec(title);
  return m ? m[1] : null;
}
