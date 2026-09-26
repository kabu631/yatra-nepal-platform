'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { adminApi, ApiError, type AdminStats } from '@/lib/api';
import { formatPrice, formatDate, formatShortDate } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import {
  AdminPageHeader, Alert, Badge, BOOKING_TONE, EmptyState, Icon, LoadingBlock, Panel, StatCard,
} from '@/components/admin/ui';

function greeting(date: Date) {
  const h = date.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Trend({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return <>No bookings in the last 60 days</>;
  if (before === 0) return <>New activity this month</>;
  const pct = Math.round(((now - before) / before) * 100);
  const up = pct >= 0;
  return (
    <span className={up ? 'text-emerald-700' : 'text-red-700'}>
      {up ? '▲' : '▼'} {Math.abs(pct)}% vs previous 30 days
    </span>
  );
}

export default function AdminDashboard() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => setToday(new Date()), []);

  useEffect(() => {
    if (!token) return;
    adminApi
      .stats(token)
      .then(setStats)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load the dashboard.'));
  }, [token]);

  const firstName = user?.fullName.split(' ')[0] ?? '';

  const header = (
    <AdminPageHeader
      eyebrow={today ? `${greeting(today)}${firstName ? `, ${firstName}` : ''}` : 'Dashboard'}
      title="Here’s how things stand"
      description={
        today
          ? today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
          : undefined
      }
      actions={
        <>
          <Link href="/admin/bookings" className="btn btn-light btn-sm">
            Bookings
          </Link>
          <Link href="/admin/tours?new=1" className="btn btn-primary btn-sm">
            <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> Add a trip
          </Link>
        </>
      }
    />
  );

  if (error) {
    return (
      <>
        {header}
        <Alert>{error}</Alert>
      </>
    );
  }
  if (!stats) {
    return (
      <>
        {header}
        <LoadingBlock label="Loading dashboard" />
      </>
    );
  }

  const npr = stats.revenue.find((r) => r.currency === 'NPR');
  const usd = stats.revenue.find((r) => r.currency === 'USD');
  const attention = stats.bookings.pending + stats.unreadMessages + stats.pendingReviews;

  return (
    <div>
      {header}

      {/* ── Headline numbers ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="brand"
          label="Revenue · NPR"
          value={formatPrice(npr?.amount ?? 0, 'NPR')}
          hint={`Commission ${formatPrice(npr?.commission ?? 0, 'NPR')}`}
          icon={<Icon name="money" />}
        />
        <StatCard
          tone="navy"
          label="Revenue · USD"
          value={formatPrice(usd?.amount ?? 0, 'USD')}
          hint={usd ? `Commission ${formatPrice(usd.commission, 'USD')}` : 'No international bookings yet'}
          icon={<Icon name="money" />}
        />
        <StatCard
          label="Bookings · last 30 days"
          value={stats.bookings.last30Days}
          hint={<Trend now={stats.bookings.last30Days} before={stats.bookings.previous30Days} />}
          href="/admin/bookings"
          icon={<Icon name="bookings" />}
        />
        <StatCard
          label="Needs attention"
          value={attention}
          hint={
            attention === 0
              ? 'All caught up'
              : [
                  stats.bookings.pending && `${stats.bookings.pending} pending`,
                  stats.unreadMessages && `${stats.unreadMessages} unread`,
                  stats.pendingReviews && `${stats.pendingReviews} reviews`,
                ]
                  .filter(Boolean)
                  .join(' · ')
          }
          href={stats.bookings.pending ? '/admin/bookings' : stats.unreadMessages ? '/admin/contact' : '/admin/reviews'}
          icon={<Icon name="messages" />}
        />
      </div>

      {/* ── Booking pipeline ── */}
      <div className="mt-4 grid grid-cols-2 gap-px border border-sand-200 bg-sand-200 shadow-card sm:grid-cols-5">
        {[
          { label: 'All bookings', value: stats.bookings.total, dot: 'bg-navy-800' },
          { label: 'Pending', value: stats.bookings.pending, dot: 'bg-amber-500' },
          { label: 'Confirmed', value: stats.bookings.confirmed, dot: 'bg-emerald-500' },
          { label: 'Completed', value: stats.bookings.completed, dot: 'bg-navy-400' },
          { label: 'Cancelled', value: stats.bookings.cancelled, dot: 'bg-sand-300' },
        ].map((s) => (
          <Link key={s.label} href="/admin/bookings" className="bg-white px-5 py-4 transition-colors hover:bg-sand-50">
            <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/50">
              <span className={`h-2 w-2 ${s.dot}`} aria-hidden="true" />
              {s.label}
            </p>
            <p className="mt-1.5 text-xl font-extrabold tabular-nums text-navy-800">{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {/* ── Recent bookings ── */}
        <Panel
          title="Latest bookings"
          description="The eight most recent, newest first"
          action={
            <Link href="/admin/bookings" className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-brand-600 hover:text-navy-800">
              See all
            </Link>
          }
          bodyClassName=""
        >
          {stats.recentBookings.length === 0 ? (
            <EmptyState
              icon={<Icon name="bookings" className="h-7 w-7" />}
              title="No bookings yet"
              body="New bookings appear here the moment a traveller checks out."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-sand-200 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-navy-800/45">
                    <th className="px-5 py-3 sm:px-6">Traveller</th>
                    <th className="px-4 py-3">Trip</th>
                    <th className="hidden px-4 py-3 md:table-cell">Departs</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-5 py-3 sm:px-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {stats.recentBookings.map((b) => (
                    <tr key={b.id} className="transition-colors hover:bg-sand-50">
                      <td className="px-5 py-3.5 sm:px-6">
                        <p className="max-w-[11rem] truncate font-bold text-navy-800">{b.user.fullName}</p>
                        <p className="max-w-[11rem] truncate text-xs text-navy-800/45">{b.user.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="max-w-[16rem] truncate font-semibold text-navy-800">{b.productTitle}</p>
                        <p className="text-xs text-navy-800/45">{categoryInfo(b.productCategory).label}</p>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-navy-800/70 md:table-cell">
                        {formatDate(b.startDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-extrabold tabular-nums text-navy-800">
                        {formatPrice(b.totalAmount, b.totalCurrency)}
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <Badge tone={BOOKING_TONE[b.status] ?? 'neutral'}>{b.status.toLowerCase().replace(/_/g, ' ')}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        {/* ── Next departures ── */}
        <Panel title="Next departures" description="How full the upcoming dates are" bodyClassName="">
          {stats.nextDepartures.length === 0 ? (
            <EmptyState
              icon={<Icon name="calendar" className="h-7 w-7" />}
              title="No upcoming dates"
              body="Add departure dates to a trip so travellers can book it."
              action={
                <Link href="/admin/tours" className="btn btn-dark btn-sm">
                  Manage trips
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-sand-100">
              {stats.nextDepartures.map((d) => {
                const pct = d.totalSlots ? Math.min(100, Math.round((d.bookedSlots / d.totalSlots) * 100)) : 0;
                const left = Math.max(0, d.totalSlots - d.bookedSlots);
                return (
                  <li key={d.id}>
                    <Link
                      href={`/admin/products/${d.product.id}/departures`}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-sand-50 sm:px-6"
                    >
                      <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center bg-navy-800 text-white">
                        <span className="text-base font-extrabold leading-none">{formatShortDate(d.startDate).split(' ')[0]}</span>
                        <span className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-brand-400">
                          {formatShortDate(d.startDate).split(' ')[1]}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-navy-800">{d.product.title}</span>
                        <span className="mt-1.5 block h-1.5 bg-sand-200">
                          <span className="block h-full bg-brand-500" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="mt-1 block text-[11px] font-semibold text-navy-800/50">
                          {d.bookedSlots}/{d.totalSlots} booked · {left === 0 ? 'full' : `${left} left`}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* ── Catalogue ── */}
        <Panel
          title="Catalogue"
          description={`${stats.products.total} live listings${stats.products.hidden ? ` · ${stats.products.hidden} hidden` : ''}`}
          bodyClassName=""
        >
          <ul className="divide-y divide-sand-100">
            {[
              { label: 'Tours & treks', value: stats.products.tours, href: '/admin/tours', icon: 'tours' as const },
              { label: 'Flights', value: stats.products.flights, href: '/admin/flights', icon: 'flights' as const },
              { label: 'Hotels', value: stats.products.hotels, href: '/admin/hotels', icon: 'hotels' as const },
              { label: 'Bus routes', value: stats.products.buses, href: '/admin/buses', icon: 'buses' as const },
            ].map((row) => (
              <li key={row.label}>
                <Link href={row.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-sand-50 sm:px-6">
                  <span className="flex h-9 w-9 items-center justify-center bg-brand-50 text-brand-600">
                    <Icon name={row.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex-1 text-sm font-bold text-navy-800">{row.label}</span>
                  <span className="text-lg font-extrabold tabular-nums text-navy-800">{row.value}</span>
                  <span className="text-navy-800/30 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        {/* ── Community ── */}
        <Panel title="Community" description="People behind the bookings" bodyClassName="">
          <ul className="divide-y divide-sand-100">
            {[
              { label: 'Registered travellers', value: stats.users, href: '/admin/users', icon: 'users' as const },
              { label: 'Active suppliers', value: stats.suppliers, href: '/admin/suppliers', icon: 'suppliers' as const },
              { label: 'Unread messages', value: stats.unreadMessages, href: '/admin/contact', icon: 'messages' as const },
              { label: 'Reviews to moderate', value: stats.pendingReviews, href: '/admin/reviews', icon: 'reviews' as const },
            ].map((row) => (
              <li key={row.label}>
                <Link href={row.href} className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-sand-50 sm:px-6">
                  <span className="flex h-9 w-9 items-center justify-center bg-navy-50 text-navy-700">
                    <Icon name={row.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="flex-1 text-sm font-bold text-navy-800">{row.label}</span>
                  <span className="text-lg font-extrabold tabular-nums text-navy-800">{row.value}</span>
                  <span className="text-navy-800/30 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        {/* ── Shortcuts ── */}
        <Panel title="Shortcuts" description="Jump straight into common jobs">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'New trip', href: '/admin/tours?new=1', icon: 'tours' as const },
              { label: 'New hotel', href: '/admin/hotels?new=1', icon: 'hotels' as const },
              { label: 'Journal post', href: '/admin/blog/new', icon: 'blog' as const },
              { label: 'Promo code', href: '/admin/promos', icon: 'promos' as const },
              { label: 'Hero images', href: '/admin/hero-images', icon: 'hero' as const },
              { label: 'Analytics', href: '/admin/analytics', icon: 'analytics' as const },
            ].map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="group flex flex-col gap-3 border border-sand-200 p-3.5 transition-colors hover:border-navy-800 hover:bg-navy-800"
              >
                <Icon name={a.icon} className="h-5 w-5 text-brand-500" />
                <span className="text-xs font-extrabold text-navy-800 group-hover:text-white">{a.label}</span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
