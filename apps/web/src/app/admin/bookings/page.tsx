'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { adminApi, type AdminBooking, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import {
  AdminPageHeader, Alert, Badge, BOOKING_TONE, Drawer, EmptyState, Icon, LoadingBlock, type BadgeTone,
} from '@/components/admin/ui';

const STATUS_FILTERS = ['ALL', 'PENDING', 'HELD', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REFUNDED'] as const;

const TONE: Record<string, BadgeTone> = {
  ...BOOKING_TONE,
  REFUNDED: 'info',
  FAILED_AFTER_PAYMENT: 'danger',
};

const PAYMENT_TONE: Record<string, BadgeTone> = {
  PAID: 'success',
  PENDING: 'warning',
  PROCESSING: 'warning',
  FAILED: 'danger',
  REFUNDED: 'info',
};

const label = (status: string) => status.toLowerCase().replace(/_/g, ' ');

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<(typeof STATUS_FILTERS)[number]>('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    const fresh = await adminApi.getBookings(token);
    setBookings(fresh);
  }, [token]);

  useEffect(() => {
    if (!token) return;
    refresh()
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load bookings.'))
      .finally(() => setLoading(false));
  }, [token, refresh]);

  async function run(id: string, action: () => Promise<unknown>) {
    setBusyId(id);
    setError('');
    try {
      await action();
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'That action failed — please try again.');
    } finally {
      setBusyId(null);
    }
  }

  const confirmBooking = (b: AdminBooking) => run(b.id, () => adminApi.confirmBooking(b.id, token!));
  const completeBooking = (b: AdminBooking) => run(b.id, () => adminApi.completeBooking(b.id, token!));
  const cancelBooking = (b: AdminBooking) => {
    if (!confirm(`Cancel ${b.user.fullName}’s booking for “${b.package.title}”?\nTheir seats go back on sale.`)) return;
    void run(b.id, () => adminApi.cancelBooking(b.id, token!));
  };
  const deleteBooking = (b: AdminBooking) => {
    if (!confirm(`Permanently delete this booking for ${b.user.fullName}?\nThis can’t be undone.`)) return;
    setOpenId(null);
    void run(b.id, () => adminApi.deleteBooking(b.id, token!));
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: bookings.length };
    for (const b of bookings) c[b.status] = (c[b.status] ?? 0) + 1;
    return c;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter(
      (b) =>
        (filter === 'ALL' || b.status === filter) &&
        (!q ||
          b.user.fullName.toLowerCase().includes(q) ||
          b.user.email.toLowerCase().includes(q) ||
          b.package.title.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q)),
    );
  }, [bookings, filter, search]);

  const open = bookings.find((b) => b.id === openId) ?? null;

  function Actions({ b, size = 'sm' }: { b: AdminBooking; size?: 'sm' | 'lg' }) {
    const busy = busyId === b.id;
    const pad = size === 'sm' ? '!px-3 !py-2' : '';
    const cancellable = ['PENDING', 'CONFIRMED', 'HELD'].includes(b.status);
    const deletable = ['CANCELLED', 'REFUNDED', 'FAILED_AFTER_PAYMENT', 'COMPLETED'].includes(b.status);
    return (
      <>
        {b.status === 'PENDING' && (
          <button type="button" onClick={() => confirmBooking(b)} disabled={busy} className={`btn btn-sm bg-emerald-600 text-white hover:bg-emerald-700 ${pad}`}>
            {busy ? '…' : 'Confirm'}
          </button>
        )}
        {b.status === 'CONFIRMED' && (
          <button type="button" onClick={() => completeBooking(b)} disabled={busy} className={`btn btn-dark btn-sm ${pad}`}>
            {busy ? '…' : 'Mark completed'}
          </button>
        )}
        {cancellable && (
          <button type="button" onClick={() => cancelBooking(b)} disabled={busy} className={`btn btn-light btn-sm ${pad}`}>
            Cancel
          </button>
        )}
        {deletable && (
          <button type="button" onClick={() => deleteBooking(b)} disabled={busy} className={`btn btn-sm border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 ${pad}`}>
            Delete
          </button>
        )}
      </>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Sales"
        title="Bookings"
        description={`${bookings.length} booking${bookings.length === 1 ? '' : 's'} · confirm new ones, complete finished trips, cancel to release seats.`}
        actions={
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Search bookings</span>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-800/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Traveller, email, trip or reference…"
              className="field py-2.5 pl-10"
            />
          </label>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="mb-5 flex gap-1.5 overflow-x-auto no-scrollbar" role="tablist" aria-label="Filter by status">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={`flex shrink-0 items-center gap-2 border px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] transition-colors ${
              filter === s ? 'border-navy-800 bg-navy-800 text-white' : 'border-sand-300 bg-white text-navy-800/60 hover:border-navy-800 hover:text-navy-800'
            }`}
          >
            {s === 'ALL' ? 'All' : label(s)}
            <span className="tabular-nums opacity-60">{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingBlock label="Loading bookings" />
      ) : filtered.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            icon={<Icon name="bookings" className="h-7 w-7" />}
            title={bookings.length === 0 ? 'No bookings yet' : 'Nothing matches'}
            body={bookings.length === 0 ? 'Bookings appear here as soon as travellers check out.' : 'Try another status or search.'}
          />
        </div>
      ) : (
        <div className="overflow-x-auto border border-sand-200 bg-white shadow-card">
          <table className="w-full min-w-[60rem] text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/45">
                <th className="px-5 py-3">Traveller</th>
                <th className="px-4 py-3">Trip</th>
                <th className="px-4 py-3">Departs</th>
                <th className="px-4 py-3 text-center">Guests</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {filtered.map((b) => (
                <tr key={b.id} className="transition-colors hover:bg-sand-50">
                  <td className="px-5 py-3.5">
                    <button type="button" onClick={() => setOpenId(b.id)} className="text-left">
                      <span className="block max-w-[12rem] truncate font-bold text-navy-800 hover:text-brand-600">{b.user.fullName}</span>
                      <span className="block max-w-[12rem] truncate text-xs text-navy-800/45">{b.user.email}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="max-w-[16rem] truncate font-semibold text-navy-800">{b.package.title}</p>
                    <p className="flex items-center gap-1.5 text-xs text-navy-800/45">
                      {categoryInfo(b.package.category).label}
                      {b.parentBookingId && <Badge tone="brand">Add-on</Badge>}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-navy-800/70">{formatDate(b.departure.startDate)}</td>
                  <td className="px-4 py-3.5 text-center font-bold tabular-nums text-navy-800">{b.numberOfTravelers}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <p className="font-extrabold tabular-nums text-navy-800">{formatPrice(b.totalAmount, b.totalCurrency)}</p>
                    <p className="text-[11px] font-semibold tabular-nums text-brand-600">
                      {formatPrice(b.commissionAmount, b.totalCurrency)} · {b.commissionPercent}%
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={TONE[b.status] ?? 'neutral'}>{label(b.status)}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Actions b={b} />
                      <button
                        type="button"
                        onClick={() => setOpenId(b.id)}
                        className="flex h-8 w-8 items-center justify-center text-navy-800/50 hover:bg-sand-100 hover:text-navy-800"
                        aria-label={`Details for ${b.user.fullName}`}
                        title="Details"
                      >
                        <Icon name="eye" className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open ? open.package.title : ''}
        subtitle={open ? `Booking ${open.id}` : undefined}
        width="max-w-xl"
        footer={
          open && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Actions b={open} size="lg" />
            </div>
          )
        }
      >
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={TONE[open.status] ?? 'neutral'}>{label(open.status)}</Badge>
              <Badge tone="info">{categoryInfo(open.package.category).label}</Badge>
              {open.parentBookingId && <Badge tone="brand">Add-on to {open.parentBookingId.slice(-8)}</Badge>}
            </div>

            <section className="border border-sand-200 bg-white p-5">
              <h3 className="field-label">Traveller</h3>
              <p className="text-base font-extrabold text-navy-800">{open.user.fullName}</p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Email</dt>
                  <dd>
                    <a href={`mailto:${open.contactEmail}`} className="font-semibold text-brand-600 hover:underline">
                      {open.contactEmail}
                    </a>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Phone</dt>
                  <dd>
                    <a href={`tel:${open.contactPhone}`} className="font-semibold text-navy-800 hover:underline">
                      {open.contactPhone}
                    </a>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Account</dt>
                  <dd className="font-semibold text-navy-800">{open.user.email}</dd>
                </div>
              </dl>
              {open.notes && <p className="mt-4 border-l-2 border-brand-500 bg-sand-50 px-4 py-3 text-sm italic text-navy-800/75">“{open.notes}”</p>}
            </section>

            <section className="border border-sand-200 bg-white p-5">
              <h3 className="field-label">Trip</h3>
              <dl className="grid gap-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Dates</dt>
                  <dd className="font-semibold text-navy-800">
                    {formatDate(open.departure.startDate)} – {formatDate(open.departure.endDate)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Guests</dt>
                  <dd className="font-semibold text-navy-800">{open.numberOfTravelers}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Location</dt>
                  <dd className="text-right font-semibold text-navy-800">{open.package.location}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Booked</dt>
                  <dd className="font-semibold text-navy-800">{formatDate(open.createdAt)}</dd>
                </div>
              </dl>
              <Link href={`/catalog/${open.package.slug}`} target="_blank" className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-navy-800 hover:text-brand-600">
                View listing <Icon name="external" className="h-3.5 w-3.5" />
              </Link>
            </section>

            <section className="border border-sand-200 bg-white p-5">
              <h3 className="field-label">Money</h3>
              <dl className="grid gap-2 text-sm">
                {open.permitFeeAmount > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy-800/50">Permit fees</dt>
                    <dd className="font-semibold tabular-nums text-navy-800">{formatPrice(open.permitFeeAmount, 'NPR')}</dd>
                  </div>
                )}
                {open.discountAmount > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-navy-800/50">Promo discount</dt>
                    <dd className="font-semibold tabular-nums text-emerald-700">−{formatPrice(open.discountAmount, open.totalCurrency)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 border-t border-sand-200 pt-2">
                  <dt className="font-bold text-navy-800">Total charged</dt>
                  <dd className="font-extrabold tabular-nums text-navy-800">{formatPrice(open.totalAmount, open.totalCurrency)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-navy-800/50">Our commission ({open.commissionPercent}%)</dt>
                  <dd className="font-bold tabular-nums text-brand-600">{formatPrice(open.commissionAmount, open.totalCurrency)}</dd>
                </div>
              </dl>

              <h4 className="field-label mt-5">Payments</h4>
              {open.payments.length === 0 ? (
                <p className="text-sm text-navy-800/50">No payment attempts yet.</p>
              ) : (
                <ul className="divide-y divide-sand-100 border border-sand-200">
                  {open.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="font-bold capitalize text-navy-800">{label(p.provider)}</span>
                      <span className="text-xs text-navy-800/45">{formatDate(p.createdAt)}</span>
                      <span className="ml-auto font-semibold tabular-nums text-navy-800">{formatPrice(p.amount, p.currency)}</span>
                      <Badge tone={PAYMENT_TONE[p.status] ?? 'neutral'}>{label(p.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              {open.externalReference && (
                <p className="mt-3 text-xs text-navy-800/50">
                  Supplier reference: <span className="font-mono font-semibold text-navy-800">{open.externalReference}</span>
                </p>
              )}
            </section>
          </div>
        )}
      </Drawer>
    </div>
  );
}
