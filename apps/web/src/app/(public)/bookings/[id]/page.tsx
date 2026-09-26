'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { bookingsApi, type Booking, ApiError } from '@/lib/api';
import { categoryInfo } from '@/lib/categories';
import { formatPrice, formatDate } from '@/lib/format';
import { bookingStatus } from '@/lib/booking-status';
import AccountShell from '@/components/account-shell';

function BookingDetail() {
  const { id } = useParams<{ id: string }>();
  const verified = useSearchParams().get('verified') === '1';
  const { token } = useAuth();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    bookingsApi
      .getById(id, token)
      .then(setBooking)
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : 'Could not load this booking.'));
  }, [token, id]);

  async function cancel() {
    if (!token || !booking) return;
    if (!window.confirm('Cancel this booking? Refunds follow our cancellation policy.')) return;
    setCancelling(true);
    setActionError('');
    try {
      setBooking(await bookingsApi.cancel(booking.id, token));
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : 'Cancellation failed. Please contact support.');
    } finally {
      setCancelling(false);
    }
  }

  if (loadError) {
    return (
      <div className="border border-dashed border-sand-300 bg-white px-6 py-14 text-center">
        <p className="font-semibold text-brand-700">{loadError}</p>
        <Link href="/bookings" className="btn btn-outline mt-6">Back to my bookings</Link>
      </div>
    );
  }
  if (!booking) return <div className="h-96 skeleton" aria-busy="true" />;

  const status = bookingStatus(booking.status);
  const addons = booking.addons ?? [];
  const sameCurrencyAddons = addons.filter((a) => a.totalCurrency === booking.totalCurrency);
  const total = booking.totalAmount + sameCurrencyAddons.reduce((sum, a) => sum + a.totalAmount, 0);
  const paid = booking.status === 'CONFIRMED' || booking.status === 'COMPLETED';
  const canCancel = booking.status === 'PENDING' || booking.status === 'CONFIRMED';
  // Add-ons are paid together with their main booking.
  const payTarget = booking.parentBookingId ?? booking.id;
  const awaitingPayment = booking.status === 'PENDING' || booking.status === 'HELD';

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        {verified && booking.status === 'CONFIRMED' && (
          <div className="flex items-start gap-4 border border-emerald-200 bg-emerald-50 p-5" role="status">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-emerald-600 text-white" aria-hidden="true">✓</span>
            <div>
              <p className="font-extrabold text-emerald-900">Payment received — you&apos;re going!</p>
              <p className="text-sm text-emerald-800/80">Your booking is confirmed. We&apos;ll be in touch with trip details before you travel.</p>
            </div>
          </div>
        )}
        {verified && booking.status === 'CANCELLED' && (
          <div className="border border-brand-500/30 bg-brand-50 p-5" role="alert">
            <p className="font-extrabold text-brand-700">Payment didn&apos;t go through</p>
            <p className="text-sm text-brand-700/80">This booking was cancelled and the places released. You can book again any time.</p>
          </div>
        )}

        <section className="border border-sand-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-sand-100 p-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">{categoryInfo(booking.package.category).label} · {booking.package.location}</p>
              <Link href={`/catalog/${booking.package.slug}`} className="mt-1 block text-2xl font-extrabold text-navy-800 hover:text-brand-600">
                {booking.package.title}
              </Link>
              <p className="mt-1 font-mono text-xs text-navy-800/45">Ref {booking.id}</p>
            </div>
            <span className={`self-start border px-3 py-1.5 text-xs font-extrabold ${status.color}`}>{status.label}</span>
          </div>
          <dl className="grid gap-px bg-sand-100 sm:grid-cols-3">
            {[
              ['Starts', formatDate(booking.departure.startDate)],
              ['Ends', formatDate(booking.departure.endDate)],
              ['Travellers', String(booking.numberOfTravelers)],
            ].map(([label, value]) => (
              <div key={label} className="bg-white p-5">
                <dt className="field-label">{label}</dt>
                <dd className="font-bold text-navy-800">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {addons.length > 0 && (
          <section className="border border-sand-200 bg-white" aria-labelledby="addons-heading">
            <h2 id="addons-heading" className="border-b border-sand-100 px-6 py-4 text-sm font-extrabold uppercase tracking-[0.14em] text-navy-800">
              Booked together ({addons.length})
            </h2>
            <ul className="divide-y divide-sand-100">
              {addons.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link href={`/catalog/${a.package.slug}`} className="font-bold text-navy-800 hover:text-brand-600">{a.package.title}</Link>
                    <p className="text-xs text-navy-800/55">
                      {formatDate(a.departure.startDate)} · {a.numberOfTravelers} traveller{a.numberOfTravelers === 1 ? '' : 's'} · {bookingStatus(a.status).label}
                    </p>
                  </div>
                  <p className="font-extrabold text-navy-800">{formatPrice(a.totalAmount, a.totalCurrency)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="border border-sand-200 bg-white p-6 text-sm">
          <h2 className="field-label">Contact on this booking</h2>
          <p className="font-semibold text-navy-800">{booking.contactEmail}</p>
          <p className="text-navy-800/70">{booking.contactPhone}</p>
          {booking.notes && <p className="mt-3 border-l-2 border-sand-300 pl-3 italic text-navy-800/60">{booking.notes}</p>}
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="bg-navy-800 p-6 text-white">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/55">{paid ? 'Total paid' : 'Total to pay'}</p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight">{formatPrice(total, booking.totalCurrency)}</p>
          <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-xs text-white/70">
            <div className="flex justify-between gap-4"><dt>Trip</dt><dd>{formatPrice(booking.totalAmount, booking.totalCurrency)}</dd></div>
            {sameCurrencyAddons.map((a) => (
              <div key={a.id} className="flex justify-between gap-4"><dt className="truncate">{a.package.title}</dt><dd>{formatPrice(a.totalAmount, a.totalCurrency)}</dd></div>
            ))}
            {booking.permitFeeAmount > 0 && (
              <div className="flex justify-between gap-4"><dt>incl. permits ({booking.permitFeeDays} days)</dt><dd>{formatPrice(booking.permitFeeAmount, 'NPR')}</dd></div>
            )}
          </dl>
        </div>
        {awaitingPayment && (
          <Link href={`/bookings/new?booking=${encodeURIComponent(payTarget)}`} className="btn btn-primary w-full">
            Complete payment
          </Link>
        )}
        {canCancel && (
          <div className="border border-sand-200 bg-white p-5">
            {actionError && <p role="alert" className="mb-3 text-sm font-semibold text-brand-700">{actionError}</p>}
            <button type="button" onClick={cancel} disabled={cancelling} className="text-sm font-bold text-navy-800/60 hover:text-brand-600 disabled:opacity-60">
              {cancelling ? 'Cancelling…' : 'Cancel this booking'}
            </button>
            <p className="mt-2 text-xs text-navy-800/45">
              See the <Link href="/refund-policy" className="underline">cancellation policy</Link>.
            </p>
          </div>
        )}
        <Link href="/contact?subject=Help%20with%20my%20booking" className="btn btn-outline w-full">Get help with this booking</Link>
      </aside>
    </div>
  );
}

export default function BookingDetailPage() {
  return (
    <AccountShell title="Booking details" tabs={false} actions={<Link href="/bookings" className="text-xs font-extrabold uppercase tracking-[0.14em] text-white/70 hover:text-white">← All bookings</Link>}>
      <Suspense fallback={<div className="h-96 skeleton" />}>
        <BookingDetail />
      </Suspense>
    </AccountShell>
  );
}
