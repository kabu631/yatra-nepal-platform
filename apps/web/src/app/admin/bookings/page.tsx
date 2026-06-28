'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { adminApi, type AdminBooking, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';

const STATUS_STYLES: Record<string, string> = {
  PENDING:            'bg-yellow-100 text-yellow-800',
  HELD:               'bg-orange-100 text-orange-800',
  CONFIRMED:          'bg-green-100  text-green-800',
  COMPLETED:          'bg-blue-100   text-blue-800',
  CANCELLED:          'bg-gray-100   text-gray-500',
  REFUNDED:           'bg-purple-100 text-purple-800',
  FAILED_AFTER_PAYMENT:'bg-red-100   text-red-700',
};

const STATUS_FILTERS = ['ALL', 'PENDING', 'HELD', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'REFUNDED'];

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings,  setBookings]  = useState<AdminBooking[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [filter,    setFilter]    = useState('ALL');
  const [actionId,  setActionId]  = useState<string | null>(null);
  const [search,    setSearch]    = useState('');

  useEffect(() => {
    if (!token) return;
    adminApi.getBookings(token)
      .then(setBookings)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load bookings.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function run(id: string, fn: () => Promise<unknown>, optimistic?: () => void) {
    if (!token) return;
    setActionId(id);
    setError('');
    try {
      await fn();
      optimistic?.();
      // Reload fresh list
      const fresh = await adminApi.getBookings(token);
      setBookings(fresh);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Action failed.');
    } finally {
      setActionId(null);
    }
  }

  function handleConfirm(id: string) {
    run(id, () => adminApi.confirmBooking(id, token!));
  }

  function handleComplete(id: string) {
    run(id, () => adminApi.completeBooking(id, token!));
  }

  function handleCancel(id: string, customerName: string) {
    if (!confirm(`Cancel booking for ${customerName}?\nThis will restore the departure slots.`)) return;
    run(id, () => adminApi.cancelBooking(id, token!));
  }

  function handleDelete(id: string, customerName: string) {
    if (!confirm(`Permanently delete this booking for ${customerName}?\nThis cannot be undone.`)) return;
    run(id, () => adminApi.deleteBooking(id, token!));
  }

  const filtered = (filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter))
    .filter((b) =>
      !search ||
      b.user.fullName.toLowerCase().includes(search.toLowerCase()) ||
      b.user.email.toLowerCase().includes(search.toLowerCase()) ||
      b.package.title.toLowerCase().includes(search.toLowerCase()),
    );

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-sm text-gray-500 mt-0.5">{bookings.length} total</p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer or tour…"
          className="px-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 w-full sm:w-64"
        />
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Status filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === s
                ? 'bg-red-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-red-300 hover:text-red-600'
            }`}
          >
            {s}
            {s !== 'ALL' && (
              <span className="ml-1.5 opacity-70">
                {bookings.filter((b) => b.status === s).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-16">No bookings found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wider border-b border-gray-100">
                  <th className="text-left px-4 py-3 font-medium">Customer</th>
                  <th className="text-left px-4 py-3 font-medium">Tour / Package</th>
                  <th className="text-left px-4 py-3 font-medium">Departure</th>
                  <th className="text-center px-4 py-3 font-medium">Pax</th>
                  <th className="text-right px-4 py-3 font-medium">Total</th>
                  <th className="text-right px-4 py-3 font-medium">Commission</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((b) => {
                  const busy = actionId === b.id;
                  const cancellable = ['PENDING', 'CONFIRMED', 'HELD'].includes(b.status);
                  const deletable   = ['CANCELLED', 'REFUNDED', 'FAILED_AFTER_PAYMENT', 'COMPLETED'].includes(b.status);

                  return (
                    <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{b.user.fullName}</p>
                        <p className="text-xs text-gray-400">{b.user.email}</p>
                      </td>
                      <td className="px-4 py-3 max-w-[180px]">
                        <p className="font-medium text-gray-800 truncate">{b.package.title}</p>
                        <p className="text-xs text-gray-400">{b.package.location}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {formatDate(b.departure.startDate)}
                      </td>
                      <td className="px-4 py-3 text-center text-gray-700">{b.numberOfTravelers}</td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900 whitespace-nowrap">
                        {formatPrice(b.totalAmount, b.totalCurrency)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600 whitespace-nowrap">
                        <p>{formatPrice(b.commissionAmount, b.totalCurrency)}</p>
                        <p className="text-xs text-gray-400">{b.commissionPercent}%</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[b.status] ?? 'bg-gray-100 text-gray-500'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {b.status === 'PENDING' && (
                            <button
                              onClick={() => handleConfirm(b.id)}
                              disabled={busy}
                              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 transition-colors"
                            >
                              {busy ? '…' : 'Confirm'}
                            </button>
                          )}
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleComplete(b.id)}
                              disabled={busy}
                              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-colors"
                            >
                              {busy ? '…' : 'Complete'}
                            </button>
                          )}
                          {cancellable && (
                            <button
                              onClick={() => handleCancel(b.id, b.user.fullName)}
                              disabled={busy}
                              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 disabled:opacity-50 transition-colors"
                            >
                              {busy ? '…' : 'Cancel'}
                            </button>
                          )}
                          {deletable && (
                            <button
                              onClick={() => handleDelete(b.id, b.user.fullName)}
                              disabled={busy}
                              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 disabled:opacity-50 transition-colors"
                            >
                              {busy ? '…' : 'Delete'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
