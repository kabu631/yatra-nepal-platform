'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { adminApi, type AdminBooking, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';

const STATUS_STYLES: Record<string, string> = {
  PENDING:            'bg-amber-100 text-amber-900 border-amber-300',
  HELD:               'bg-orange-100 text-orange-900 border-orange-300',
  CONFIRMED:          'bg-emerald-100 text-emerald-900 border-emerald-300',
  COMPLETED:          'bg-blue-100 text-blue-900 border-blue-300',
  CANCELLED:          'bg-slate-100 text-slate-600 border-slate-300',
  REFUNDED:           'bg-purple-100 text-purple-900 border-purple-300',
  FAILED_AFTER_PAYMENT:'bg-red-100 text-red-900 border-red-300',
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
      <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-1">
            Bookings Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#19284D] tracking-tight">
            All Traveler Bookings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">{bookings.length} total bookings recorded</p>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer, email or tour…"
          className="px-4 py-2.5 text-xs font-semibold border border-slate-300 rounded-none focus:outline-none focus:border-[#FF5B00] bg-white w-full sm:w-72"
        />
      </div>

      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-300 rounded-none text-red-800 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Status filters */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-2 rounded-none text-[11px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
              filter === s
                ? 'bg-[#FF5B00] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-[#19284D] hover:text-[#19284D]'
            }`}
          >
            {s}
            {s !== 'ALL' && (
              <span className="ml-1.5 opacity-80 bg-slate-100 text-[#19284D] px-1 py-0.2 border border-slate-200">
                {bookings.filter((b) => b.status === s).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-none shadow-xs border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-16 font-medium">No bookings match the specified criteria.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#19284D] text-white text-[11px] font-extrabold uppercase tracking-wider">
                  <th className="text-left px-5 py-3">Customer</th>
                  <th className="text-left px-5 py-3">Tour / Package</th>
                  <th className="text-left px-5 py-3">Departure Date</th>
                  <th className="text-center px-5 py-3">Pax</th>
                  <th className="text-right px-5 py-3">Total</th>
                  <th className="text-right px-5 py-3">Commission</th>
                  <th className="text-left px-5 py-3">Status</th>
                  <th className="text-left px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => {
                  const busy = actionId === b.id;
                  const cancellable = ['PENDING', 'CONFIRMED', 'HELD'].includes(b.status);
                  const deletable   = ['CANCELLED', 'REFUNDED', 'FAILED_AFTER_PAYMENT', 'COMPLETED'].includes(b.status);

                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#19284D]">{b.user.fullName}</p>
                        <p className="text-xs text-slate-400">{b.user.email}</p>
                      </td>
                      <td className="px-5 py-3.5 max-w-[200px]">
                        <p className="font-medium text-slate-800 truncate">{b.package.title}</p>
                        <p className="text-xs text-slate-400">{b.package.location}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap text-xs font-semibold">
                        {formatDate(b.departure.startDate)}
                      </td>
                      <td className="px-5 py-3.5 text-center font-bold text-[#19284D]">{b.numberOfTravelers}</td>
                      <td className="px-5 py-3.5 text-right font-heading font-extrabold text-[#19284D] whitespace-nowrap">
                        {formatPrice(b.totalAmount, b.totalCurrency)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-600 whitespace-nowrap text-xs">
                        <p className="font-bold text-[#FF5B00]">{formatPrice(b.commissionAmount, b.totalCurrency)}</p>
                        <p className="text-[10px] text-slate-400">{b.commissionPercent}% margin</p>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-none border ${STATUS_STYLES[b.status] ?? 'bg-slate-100 text-slate-600 border-slate-300'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1.5">
                          {b.status === 'PENDING' && (
                            <button
                              onClick={() => handleConfirm(b.id)}
                              disabled={busy}
                              className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {busy ? '…' : 'Confirm'}
                            </button>
                          )}
                          {b.status === 'CONFIRMED' && (
                            <button
                              onClick={() => handleComplete(b.id)}
                              disabled={busy}
                              className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-none bg-[#19284D] hover:bg-slate-800 text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {busy ? '…' : 'Complete'}
                            </button>
                          )}
                          {cancellable && (
                            <button
                              onClick={() => handleCancel(b.id, b.user.fullName)}
                              disabled={busy}
                              className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-none bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {busy ? '…' : 'Cancel'}
                            </button>
                          )}
                          {deletable && (
                            <button
                              onClick={() => handleDelete(b.id, b.user.fullName)}
                              disabled={busy}
                              className="text-[11px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-none bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 disabled:opacity-50 transition-colors cursor-pointer"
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
    </div>
  );
}

