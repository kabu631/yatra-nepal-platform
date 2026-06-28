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
  PENDING:   'bg-amber-100  text-amber-700',
  CONFIRMED: 'bg-green-100  text-green-700',
  COMPLETED: 'bg-blue-100   text-blue-700',
  CANCELLED: 'bg-gray-100   text-gray-500',
  HELD:      'bg-orange-100 text-orange-700',
};

const CAT_ICON: Record<string, string> = {
  TREKKING: '🥾', EXPEDITION: '⛰️', ADVENTURE: '🧗',
  TOUR_PACKAGE: '🗺️', TOUR_TRAVEL: '🚌', SPIRITUAL_CULTURAL: '🛕',
  HOTEL: '🏨', BUS: '🚍', FLIGHT: '✈️',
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
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
    </div>
  );

  if (error) return <p className="text-red-600 py-8">{error}</p>;
  if (!stats) return null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Platform overview — all time</p>
      </div>

      {/* Revenue row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-red-600 to-red-700 text-white rounded-2xl p-5 shadow-md">
          <p className="text-red-200 text-xs font-semibold uppercase tracking-wider mb-1">Total Revenue</p>
          <p className="text-3xl font-extrabold">{formatPrice(stats.revenue, 'NPR')}</p>
          <p className="text-red-200 text-xs mt-1">Confirmed + Completed bookings</p>
        </div>
        <div className="bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-2xl p-5 shadow-md">
          <p className="text-purple-200 text-xs font-semibold uppercase tracking-wider mb-1">Commission Earned</p>
          <p className="text-3xl font-extrabold">{formatPrice(stats.commission, 'NPR')}</p>
          <p className="text-purple-200 text-xs mt-1">Platform fee on confirmed bookings</p>
        </div>
      </div>

      {/* Booking status row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Bookings', value: stats.bookings.total,     color: 'bg-blue-50  border-blue-200  text-blue-700',   href: '/admin/bookings' },
          { label: 'Pending',        value: stats.bookings.pending,    color: 'bg-amber-50 border-amber-200 text-amber-700',  href: '/admin/bookings' },
          { label: 'Confirmed',      value: stats.bookings.confirmed,  color: 'bg-green-50 border-green-200 text-green-700',  href: '/admin/bookings' },
          { label: 'Completed',      value: stats.bookings.completed,  color: 'bg-gray-50  border-gray-200  text-gray-700',   href: '/admin/bookings' },
        ].map(({ label, value, color, href }) => (
          <Link key={label} href={href}
            className={`rounded-2xl border p-4 hover:shadow-sm transition-shadow ${color}`}
          >
            <p className="text-xs font-medium opacity-70 mb-1">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </Link>
        ))}
      </div>

      {/* Services + Platform row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service counts */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5">
          <h2 className="font-bold text-gray-900 mb-4">Services</h2>
          <div className="space-y-3">
            {[
              { label: 'Tours & Treks',  value: stats.products.tours,  icon: '🏔', href: '/admin/tours' },
              { label: 'Hotels',         value: stats.products.hotels, icon: '🏨', href: '/admin/hotels' },
              { label: 'Bus Routes',     value: stats.products.buses,  icon: '🚍', href: '/admin/buses' },
            ].map(({ label, value, icon, href }) => (
              <Link key={label} href={href}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{icon}</span>
                  <span className="font-medium text-gray-800 text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-gray-900">{value}</span>
                  <span className="text-gray-300 group-hover:text-gray-500 text-xs transition-colors">→</span>
                </div>
              </Link>
            ))}
            <div className="border-t border-gray-50 pt-3 flex items-center justify-between px-3">
              <span className="text-sm text-gray-500">All listings</span>
              <span className="font-bold text-gray-800">{stats.products.total}</span>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5">
          <h2 className="font-bold text-gray-900 mb-4">Platform</h2>
          <div className="space-y-3">
            {[
              { label: 'Registered Users', value: stats.users,     icon: '👥', href: '/admin/users' },
              { label: 'Active Suppliers', value: stats.suppliers, icon: '🏢', href: '/admin/suppliers' },
            ].map(({ label, value, icon, href }) => (
              <Link key={label} href={href}
                className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{icon}</span>
                  <span className="font-medium text-gray-800 text-sm">{label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-bold text-gray-900">{value}</span>
                  <span className="text-gray-300 group-hover:text-gray-500 text-xs transition-colors">→</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="border-t border-gray-100 mt-4 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: '+ Add Tour',    href: '/admin/tours' },
                { label: '+ Add Hotel',   href: '/admin/hotels' },
                { label: '+ Add Bus',     href: '/admin/buses' },
                { label: 'Edit Pages',    href: '/admin/cms' },
              ].map(({ label, href }) => (
                <Link key={label} href={href}
                  className="text-xs font-semibold text-center bg-gray-50 hover:bg-red-50 hover:text-red-600 text-gray-600 px-3 py-2 rounded-lg transition-colors border border-gray-100 hover:border-red-200"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent bookings */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">Recent Bookings</h2>
          <Link href="/admin/bookings" className="text-sm text-red-600 hover:underline font-medium">
            View all →
          </Link>
        </div>

        {stats.recentBookings.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider">
                  <th className="text-left px-5 py-3 font-medium">Customer</th>
                  <th className="text-left px-5 py-3 font-medium">Product</th>
                  <th className="text-left px-5 py-3 font-medium hidden sm:table-cell">Date</th>
                  <th className="text-right px-5 py-3 font-medium">Amount</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats.recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900 truncate max-w-[140px]">{b.user.fullName}</p>
                      <p className="text-xs text-gray-400 truncate max-w-[140px]">{b.user.email}</p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-gray-800 truncate max-w-[180px]">
                        {CAT_ICON[b.productCategory] ?? '🌏'} {b.productTitle}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-gray-500 hidden sm:table-cell whitespace-nowrap">
                      {formatDate(b.startDate)}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                      {formatPrice(b.totalAmount, b.totalCurrency)}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_PILL[b.status] ?? 'bg-gray-100 text-gray-500'}`}>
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
