'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { bookingsApi, type Booking, ApiError } from '@/lib/api';
import { categoryInfo } from '@/lib/categories';
import { formatPrice, formatDate } from '@/lib/format';
import { bookingStatus } from '@/lib/booking-status';
import AccountShell from '@/components/account-shell';


function bookingTotal(b: Booking) {
  const addons = (b.addons ?? []).filter((a) => a.totalCurrency === b.totalCurrency);
  return b.totalAmount + addons.reduce((sum, a) => sum + a.totalAmount, 0);
}

export default function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [justPaid, setJustPaid] = useState(false);

  // Arriving from a verified payment (/bookings?verified=1).
  useEffect(() => {
    setJustPaid(new URLSearchParams(window.location.search).get('verified') === '1');
  }, []);

  useEffect(() => {
    if (!token) return;
    bookingsApi
      .getMyBookings(token)
      .then(setBookings)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load your bookings.'))
      .finally(() => setLoading(false));
  }, [token]);

  const now = Date.now();
  const upcoming = bookings.filter((b) => Date.parse(b.departure.startDate) >= now && b.status !== 'CANCELLED');
  const past = bookings.filter((b) => !upcoming.includes(b));

  return (
    <AccountShell title="My bookings" subtitle="Trips, add-ons and payments in one place.">
      {justPaid && (
        <p role="status" className="mb-6 border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800">
          Payment received — your booking is confirmed. Have a wonderful trip!
        </p>
      )}
      {error && <p role="alert" className="mb-6 border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{error}</p>}

      {loading ? (
        <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-24 skeleton" />)}</div>
      ) : bookings.length === 0 ? (
        <div className="border border-dashed border-sand-300 bg-white px-6 py-16 text-center">
          <p className="font-display text-3xl italic text-brand-500">No trips yet</p>
          <p className="mx-auto mt-3 max-w-sm text-sm text-navy-800/60">When you book, your trips and add-ons will appear here — with payment status and everything you need.</p>
          <Link href="/catalog" className="btn btn-primary mt-6">Find your first trip</Link>
        </div>
      ) : (
        <div className="space-y-12">
          {[{ title: 'Upcoming', list: upcoming }, { title: 'Past & cancelled', list: past }]
            .filter((group) => group.list.length > 0)
            .map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h2 className="field-label">{group.title}</h2>
                <ul className="space-y-3">
                  {group.list.map((b) => {
                    const status = bookingStatus(b.status);
                    const addons = b.addons?.length ?? 0;
                    return (
                      <li key={b.id}>
                        <Link href={`/bookings/${b.id}`} className="group grid gap-4 border border-sand-200 bg-white p-5 transition-shadow hover:shadow-card sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-600">{categoryInfo(b.package.category).label} · {b.package.location}</p>
                            <p className="mt-1 truncate text-lg font-extrabold text-navy-800 group-hover:text-brand-600">{b.package.title}</p>
                            <p className="mt-1 text-sm text-navy-800/60">
                              {formatDate(b.departure.startDate)} · {b.numberOfTravelers} traveller{b.numberOfTravelers === 1 ? '' : 's'}
                              {addons > 0 && <span className="font-bold text-navy-800"> · +{addons} add-on{addons === 1 ? '' : 's'}</span>}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                            <span className={`border px-2.5 py-1 text-[11px] font-extrabold ${status.color}`}>{status.label}</span>
                            <p className="text-lg font-extrabold text-navy-800">{formatPrice(bookingTotal(b), b.totalCurrency)}</p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
        </div>
      )}
    </AccountShell>
  );
}
