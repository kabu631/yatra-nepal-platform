/** Customer-facing label and colour for each booking status. */
export const BOOKING_STATUS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Awaiting payment', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  HELD: { label: 'Held — pay to confirm', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  CONFIRMED: { label: 'Confirmed', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  COMPLETED: { label: 'Completed', color: 'bg-navy-50 text-navy-700 border-navy-100' },
  CANCELLED: { label: 'Cancelled', color: 'bg-sand-100 text-navy-800/50 border-sand-200' },
  REFUNDED: { label: 'Refunded', color: 'bg-violet-50 text-violet-800 border-violet-200' },
  FAILED_AFTER_PAYMENT: { label: 'Issue — refund in progress', color: 'bg-brand-50 text-brand-700 border-brand-200' },
};

export function bookingStatus(status: string) {
  return BOOKING_STATUS[status] ?? { label: status, color: 'bg-sand-100 text-navy-800/60 border-sand-200' };
}
