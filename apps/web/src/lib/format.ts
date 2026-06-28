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
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }
  return `${amount.toLocaleString()} ${currency}`;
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

/** Number of available slots in a departure. */
export function availableSlots(totalSlots: number, bookedSlots: number): number {
  return Math.max(0, totalSlots - bookedSlots);
}
