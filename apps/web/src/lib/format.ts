import type { DepartureSummary } from './api';

/**
 * Format an amount stored in the smallest currency unit to a display string.
 * NPR is stored in paisa (1 NPR = 100 paisa).
 * USD is stored in cents (1 USD = 100 cents).
 */
export function formatPrice(amountInSmallest: number, currency: string): string {
  const amount = amountInSmallest / 100;
  if (currency === 'NPR') {
    return `NPR ${amount.toLocaleString('en-IN')}`;
  }
  if (currency === 'USD') {
    // Whole dollars read cleaner, but never round away real cents (e.g. $338.35).
    const digits = amountInSmallest % 100 === 0 ? 0 : 2;
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  }
  return `${amount.toLocaleString('en-US')} ${currency}`;
}

/** Format an ISO date string (e.g. "2026-09-01T00:00:00.000Z") to "1 Sep 2026". */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** "12 Oct" — compact date for chips and calendars. */
export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Number of available slots in a departure. */
export function availableSlots(totalSlots: number, bookedSlots: number): number {
  return Math.max(0, totalSlots - bookedSlots);
}

export interface FromPrice {
  local: number;         // smallest unit
  localCurrency: string;
  foreign: number | null; // USD cents for international visitors; null = not offered
  was: number | null;    // base price when the next departure is discounted below it
}

/**
 * The "from" price shown on cards: the next departure's price when it has one,
 * otherwise the product's base price.
 */
export function fromPrice(p: {
  priceAmount: number;
  priceCurrency: string;
  foreignPriceAmount: number | null;
  departures?: Pick<DepartureSummary, 'priceAmount' | 'priceCurrency' | 'foreignPriceAmount'>[];
}): FromPrice {
  const dep = p.departures?.[0];
  const hasDepPrice = dep?.priceAmount != null;
  const local = hasDepPrice ? dep!.priceAmount! : p.priceAmount;
  return {
    local,
    localCurrency: hasDepPrice ? dep!.priceCurrency : p.priceCurrency,
    foreign: dep?.foreignPriceAmount ?? p.foreignPriceAmount ?? null,
    was: hasDepPrice && local < p.priceAmount ? p.priceAmount : null,
  };
}

/** "1 day" / "14 days" / "2 h flight" etc. */
export function formatDuration(days: number, unit: string): string {
  if (unit === 'days') return `${days} ${days === 1 ? 'day' : 'days'}`;
  return `${days} ${unit}`;
}
