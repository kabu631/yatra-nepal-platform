'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { formatPrice } from '@/lib/format';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

const CAT_LABEL: Record<string, string> = {
  TREKKING: 'Trekking', EXPEDITION: 'Expedition', ADVENTURE: 'Adventure',
  TOUR_PACKAGE: 'Tour Package', TOUR_TRAVEL: 'Tours & Travel',
  SPIRITUAL_CULTURAL: 'Spiritual', HOTEL: 'Hotel', BUS: 'Bus', FLIGHT: 'Flight',
};
const CAT_COLOR: Record<string, string> = {
  TREKKING: 'bg-green-500', EXPEDITION: 'bg-purple-500', ADVENTURE: 'bg-orange-500',
  TOUR_PACKAGE: 'bg-blue-500', TOUR_TRAVEL: 'bg-teal-500', SPIRITUAL_CULTURAL: 'bg-amber-500',
  HOTEL: 'bg-rose-500', BUS: 'bg-indigo-500', FLIGHT: 'bg-sky-500',
};

interface MonthRow   { month: string; revenue: number; bookings: number }
interface CatRow     { category: string; revenue: number; bookings: number }
interface PackageRow { id: string; title: string; category: string; revenue: number; bookings: number }
interface Analytics  { monthly: MonthRow[]; byCategory: CatRow[]; topPackages: PackageRow[] }

function MONTH_LABEL(m: string) {
  const [y, mo] = m.split('-');
  return new Date(+y, +mo - 1).toLocaleString('default', { month: 'short', year: '2-digit' });
}

function BarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex items-end gap-2 h-40 w-full">
      {data.map((d) => (
        <div key={d.label} className="flex-1 flex flex-col items-center gap-1 group relative">
          <div
            className={`w-full rounded-t-md ${d.color} transition-all duration-300`}
            style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 4 : 0 }}
          />
          <span className="text-[10px] text-gray-400 leading-none">{d.label}</span>
          {/* Tooltip */}
          <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] rounded px-2 py-1 opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-10">
            {d.label}: {d.value.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { token }                = useAuth();
  const [data,    setData]       = useState<Analytics | null>(null);
  const [loading, setLoading]    = useState(true);
  const [error,   setError]      = useState('');
  const [metric,  setMetric]     = useState<'revenue' | 'bookings'>('revenue');

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/admin/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError('Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-full animate-spin" />
    </div>
  );
  if (error)   return <p className="text-red-600 py-8">{error}</p>;
  if (!data)   return null;

  const monthlyChartData = data.monthly.map((r) => ({
    label: MONTH_LABEL(r.month),
    value: metric === 'revenue' ? Math.round(r.revenue / 100) : r.bookings,
    color: metric === 'revenue' ? 'bg-red-500' : 'bg-blue-500',
  }));

  const totalRevenue  = data.monthly.reduce((s, r) => s + r.revenue, 0);
  const totalBookings = data.monthly.reduce((s, r) => s + r.bookings, 0);
  const catMax        = Math.max(...data.byCategory.map((c) => c.revenue), 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Last 12 months — confirmed & completed bookings only</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-red-600 to-red-700 text-white rounded-2xl p-5">
          <p className="text-red-200 text-xs font-semibold uppercase tracking-wider mb-1">12-Month Revenue</p>
          <p className="text-3xl font-extrabold">{formatPrice(totalRevenue, 'NPR')}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl p-5">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider mb-1">12-Month Bookings</p>
          <p className="text-3xl font-extrabold">{totalBookings.toLocaleString()}</p>
        </div>
      </div>

      {/* Monthly chart */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900">Monthly trend</h2>
          <div className="flex gap-2">
            {(['revenue', 'bookings'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                  metric === m
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {m === 'revenue' ? 'Revenue' : 'Bookings'}
              </button>
            ))}
          </div>
        </div>
        {monthlyChartData.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-12">No confirmed bookings yet.</p>
        ) : (
          <BarChart data={monthlyChartData} />
        )}
      </div>

      {/* Category breakdown + Top packages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By category */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-900 mb-4">Revenue by category</h2>
          {data.byCategory.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No data yet.</p>
          ) : (
            <div className="space-y-3">
              {data.byCategory.map((r) => (
                <div key={r.category}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-700 font-medium">{CAT_LABEL[r.category] ?? r.category}</span>
                    <span className="text-gray-500">{formatPrice(r.revenue, 'NPR')}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${CAT_COLOR[r.category] ?? 'bg-gray-400'}`}
                      style={{ width: `${(r.revenue / catMax) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{r.bookings} booking{r.bookings !== 1 ? 's' : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top packages */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-900 mb-4">Top packages</h2>
          {data.topPackages.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No data yet.</p>
          ) : (
            <div className="space-y-2">
              {data.topPackages.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-xs font-bold text-gray-400 w-5 text-right shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.title}</p>
                    <p className="text-xs text-gray-400">{CAT_LABEL[p.category] ?? p.category} · {p.bookings} booking{p.bookings !== 1 ? 's' : ''}</p>
                  </div>
                  <span className="text-sm font-bold text-gray-900 whitespace-nowrap">
                    {formatPrice(p.revenue, 'NPR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
