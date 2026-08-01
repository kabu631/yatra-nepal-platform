'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { formatPrice, formatDate } from '@/lib/format';

interface DashStats {
  bookings: { total: number; pending: number; confirmed: number; completed: number; cancelled: number };
  revenue: number;
  commission: number;
  products: { total: number; tours: number; hotels: number; buses: number };
  users: number;
  suppliers: number;
  recentBookings: {
    id: string; status: string; totalAmount: number; totalCurrency: string;
    createdAt: string; startDate: string;
    user: { fullName: string; email: string };
    productTitle: string; productCategory: string;
  }[];
}

const STATUS_PILL: Record<string, string> = {
  PENDING:   'bg-amber-100 text-amber-800 border-amber-300',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  COMPLETED: 'bg-blue-100 text-blue-800 border-blue-300',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-300',
  HELD:      'bg-orange-100 text-orange-800 border-orange-300',
};

const CATEGORY_BADGE: Record<string, string> = {
  TREKKING: 'Trek',
  EXPEDITION: 'Expedition',
  ADVENTURE: 'Adventure',
  TOUR_PACKAGE: 'Tour',
  TOUR_TRAVEL: 'Bus',
  SPIRITUAL_CULTURAL: 'Spiritual',
  HOTEL: 'Hotel',
  BUS: 'Bus',
  FLIGHT: 'Flight',
};

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats,   setStats]   = useState<DashStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => setError('Failed to load dashboard data'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );

  if (error) return <p className="text-red-600 font-bold py-8">{error}</p>;
  if (!stats) return null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-1">
            Executive Overview
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#19284D] tracking-tight">
            Dashboard &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">Platform performance overview — lifetime metrics</p>
        </div>
      </div>

      {/* Revenue row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-[#FF5B00] text-white rounded-none p-6 shadow-md border border-[#e05000] relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-none pointer-events-none rotate-12" />
          <p className="text-white/80 text-xs font-extrabold uppercase tracking-widest mb-1">Total Revenue</p>
          <p className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight mb-1">
            {formatPrice(stats.revenue, 'NPR')}
          </p>
          <p className="text-white/90 text-xs font-medium">Confirmed &amp; completed bookings snapshot</p>
        </div>

        <div className="bg-[#19284D] text-white rounded-none p-6 shadow-md border border-slate-800 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-[#FF5B00]/10 rounded-none pointer-events-none rotate-12" />
          <p className="text-[#FF5B00] text-xs font-extrabold uppercase tracking-widest mb-1">Commission Earned</p>
          <p className="text-3xl sm:text-4xl font-heading font-extrabold tracking-tight mb-1">
            {formatPrice(stats.commission, 'NPR')}
          </p>
          <p className="text-slate-300 text-xs font-medium">Platform commission margin collected</p>
        </div>
      </div>

      {/* Booking status row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Bookings', value: stats.bookings.total,     color: 'bg-white border-slate-200 text-[#19284D]', href: '/admin/bookings' },
          { label: 'Pending',        value: stats.bookings.pending,    color: 'bg-amber-50/60 border-amber-200 text-amber-900', href: '/admin/bookings' },
          { label: 'Confirmed',      value: stats.bookings.confirmed,  color: 'bg-emerald-50/60 border-emerald-200 text-emerald-900', href: '/admin/bookings' },
          { label: 'Completed',      value: stats.bookings.completed,  color: 'bg-blue-50/60 border-blue-200 text-blue-900', href: '/admin/bookings' },
        ].map(({ label, value, color, href }) => (
          <Link key={label} href={href}
            className={`rounded-none border p-5 shadow-xs hover:border-[#FF5B00] transition-colors ${color}`}
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-1">{label}</p>
            <p className="text-2xl sm:text-3xl font-heading font-extrabold text-[#19284D]">{value}</p>
          </Link>
        ))}
      </div>

      {/* Services + Platform row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service counts */}
        <div className="bg-white border border-slate-200 rounded-none shadow-xs p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-heading font-bold text-[#19284D] uppercase text-xs tracking-wider">Catalog Services</h2>
            <span className="text-xs font-extrabold text-[#FF5B00] bg-[#FFF4EE] px-2.5 py-1 rounded-none border border-[#FF5B00]/20">
              {stats.products.total} Total Listings
            </span>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'Tours & Treks',
                value: stats.products.tours,
                href: '/admin/tours',
                icon: (
                  <svg className="w-5 h-5 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                ),
              },
              {
                label: 'Hotels',
                value: stats.products.hotels,
                href: '/admin/hotels',
                icon: (
                  <svg className="w-5 h-5 text-[#19284D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                ),
              },
              {
                label: 'Bus Routes',
                value: stats.products.buses,
                href: '/admin/buses',
                icon: (
                  <svg className="w-5 h-5 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8m-8 4h8m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                ),
              },
            ].map(({ label, value, icon, href }) => (
              <Link key={label} href={href}
                className="flex items-center justify-between p-3.5 rounded-none bg-slate-50 border border-slate-100 hover:border-[#FF5B00]/40 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white border border-slate-200 rounded-none flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <span className="font-bold text-[#19284D] text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-heading font-extrabold text-[#19284D]">{value}</span>
                  <span className="text-slate-400 group-hover:text-[#FF5B00] text-xs transition-colors">→</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Quick actions */}
        <div className="bg-white border border-slate-200 rounded-none shadow-xs p-6">
          <div className="border-b border-slate-100 pb-4 mb-4">
            <h2 className="font-heading font-bold text-[#19284D] uppercase text-xs tracking-wider">Platform &amp; Stakeholders</h2>
          </div>

          <div className="space-y-3 mb-6">
            {[
              {
                label: 'Registered Travelers',
                value: stats.users,
                href: '/admin/users',
                icon: (
                  <svg className="w-5 h-5 text-[#19284D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                ),
              },
              {
                label: 'Active Operators & Suppliers',
                value: stats.suppliers,
                href: '/admin/suppliers',
                icon: (
                  <svg className="w-5 h-5 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                ),
              },
            ].map(({ label, value, icon, href }) => (
              <Link key={label} href={href}
                className="flex items-center justify-between p-3.5 rounded-none bg-slate-50 border border-slate-100 hover:border-[#FF5B00]/40 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-white border border-slate-200 rounded-none flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                  <span className="font-bold text-[#19284D] text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-heading font-extrabold text-[#19284D]">{value}</span>
                  <span className="text-slate-400 group-hover:text-[#FF5B00] text-xs transition-colors">→</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-3">Quick Management Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: '+ Add Tour Package', href: '/admin/tours' },
                { label: '+ Add Hotel Listing', href: '/admin/hotels' },
                { label: '+ Add Bus Departure', href: '/admin/buses' },
                { label: 'Manage Pages',        href: '/admin/cms' },
              ].map(({ label, href }) => (
                <Link key={label} href={href}
                  className="text-xs font-extrabold text-center bg-[#19284D] hover:bg-[#FF5B00] text-white px-3 py-2.5 rounded-none transition-colors uppercase tracking-wider shadow-xs"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent bookings */}
      <div className="bg-white rounded-none shadow-xs border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="font-heading font-bold text-[#19284D] text-base">Recent Traveler Bookings</h2>
            <p className="text-xs text-slate-500">Live transaction stream</p>
          </div>
          <Link href="/admin/bookings" className="text-xs font-extrabold text-[#FF5B00] hover:underline uppercase tracking-wider">
            View All Bookings →
          </Link>
        </div>

        {stats.recentBookings.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-12">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#19284D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  <th className="text-left px-6 py-3">Traveler</th>
                  <th className="text-left px-6 py-3">Service / Package</th>
                  <th className="text-left px-6 py-3 hidden sm:table-cell">Departure Date</th>
                  <th className="text-right px-6 py-3">Total Amount</th>
                  <th className="text-left px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-[#19284D] truncate max-w-[160px]">{b.user.fullName}</p>
                      <p className="text-xs text-slate-400 truncate max-w-[160px]">{b.user.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-[#F5F7FA] text-[#19284D] border border-slate-200 shrink-0">
                          {CATEGORY_BADGE[b.productCategory] ?? 'Package'}
                        </span>
                        <p className="text-slate-800 font-medium truncate max-w-[200px]">
                          {b.productTitle}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 hidden sm:table-cell whitespace-nowrap text-xs font-semibold">
                      {formatDate(b.startDate)}
                    </td>
                    <td className="px-6 py-4 text-right font-heading font-extrabold text-[#19284D] whitespace-nowrap">
                      {formatPrice(b.totalAmount, b.totalCurrency)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-none border ${STATUS_PILL[b.status] ?? 'bg-slate-100 text-slate-600 border-slate-300'}`}>
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

