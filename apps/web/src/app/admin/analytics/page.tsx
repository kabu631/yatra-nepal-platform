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
    <div className="flex items-end gap-2 h-44 w-full pt-6 pb-2">
      {data.map((d) => (
        <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 group relative">
          <div
            className={`w-full rounded-none ${d.color} transition-all duration-300`}
            style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 4 : 0 }}
          />
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-none">{d.label}</span>
          {/* Tooltip */}
          <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 bg-[#19284D] text-white text-[10px] font-extrabold rounded-none px-2 py-1 opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none z-10 shadow-md border border-slate-700">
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
      <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );
  if (error)   return <p className="text-red-600 font-bold py-8">{error}</p>;
  if (!data)   return null;

  const monthlyChartData = data.monthly.map((r) => ({
    label: MONTH_LABEL(r.month),
    value: metric === 'revenue' ? Math.round(r.revenue / 100) : r.bookings,
    color: metric === 'revenue' ? 'bg-[#FF5B00]' : 'bg-[#19284D]',
  }));

  const totalRevenue  = data.monthly.reduce((s, r) => s + r.revenue, 0);
  const totalBookings = data.monthly.reduce((s, r) => s + r.bookings, 0);
  const catMax        = Math.max(...data.byCategory.map((c) => c.revenue), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-1">
          Executive Analytics
        </div>
        <h1 className="text-xl sm:text-2xl font-heading font-bold text-[#19284D] tracking-tight">
          Performance &amp; Revenue Analytics
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Last 12 months — confirmed &amp; completed bookings breakdown</p>
      </div>

      {/* Summary cards — Sunset Orange & Royal Navy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#FF5B00] text-white rounded-none p-5 shadow-xs border border-[#e05000] relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-white/10 rounded-none pointer-events-none rotate-12" />
          <p className="text-white/80 text-[10px] font-extrabold uppercase tracking-widest mb-1">12-Month Revenue</p>
          <p className="text-2xl sm:text-3xl font-heading font-bold tracking-tight">{formatPrice(totalRevenue, 'NPR')}</p>
        </div>
        <div className="bg-[#19284D] text-white rounded-none p-5 shadow-xs border border-slate-800 relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-[#FF5B00]/10 rounded-none pointer-events-none rotate-12" />
          <p className="text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-widest mb-1">12-Month Bookings</p>
          <p className="text-2xl sm:text-3xl font-heading font-bold tracking-tight">{totalBookings.toLocaleString()}</p>
        </div>
      </div>

      {/* Monthly chart */}
      <div className="bg-white rounded-none border border-slate-200 shadow-xs p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div>
            <h2 className="font-heading font-bold text-[#19284D] text-sm uppercase tracking-wider">Monthly Financial Trend</h2>
            <p className="text-xs text-slate-400">12-month performance timeline</p>
          </div>
          <div className="flex gap-1.5">
            {(['revenue', 'bookings'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMetric(m)}
                className={`text-xs font-extrabold px-3 py-1.5 rounded-none uppercase tracking-wider transition-colors cursor-pointer ${
                  metric === m
                    ? 'bg-[#19284D] text-[#FF5B00] border border-[#19284D]'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {m === 'revenue' ? 'Revenue' : 'Bookings'}
              </button>
            ))}
          </div>
        </div>
        {monthlyChartData.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-12">No confirmed bookings recorded yet.</p>
        ) : (
          <BarChart data={monthlyChartData} />
        )}
      </div>

      {/* Category breakdown + Top packages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* By category */}
        <div className="bg-white rounded-none border border-slate-200 shadow-xs p-5">
          <h2 className="font-heading font-bold text-[#19284D] text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
            Revenue by Category
          </h2>
          {data.byCategory.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No data available yet.</p>
          ) : (
            <div className="space-y-4">
              {data.byCategory.map((r) => (
                <div key={r.category}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#19284D] font-bold">{CAT_LABEL[r.category] ?? r.category}</span>
                    <span className="text-[#FF5B00] font-heading font-extrabold">{formatPrice(r.revenue, 'NPR')}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-none overflow-hidden border border-slate-200">
                    <div
                      className="h-full rounded-none bg-[#FF5B00] transition-all"
                      style={{ width: `${(r.revenue / catMax) * 100}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-1">{r.bookings} booking{r.bookings !== 1 ? 's' : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top packages */}
        <div className="bg-white rounded-none border border-slate-200 shadow-xs p-5">
          <h2 className="font-heading font-bold text-[#19284D] text-sm uppercase tracking-wider border-b border-slate-100 pb-3 mb-4">
            Top Performing Packages
          </h2>
          {data.topPackages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No data available yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topPackages.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                  <span className="text-xs font-extrabold text-[#FF5B00] bg-[#FFF4EE] w-6 h-6 flex items-center justify-center shrink-0 border border-[#FF5B00]/20">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#19284D] truncate">{p.title}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{CAT_LABEL[p.category] ?? p.category} · {p.bookings} booking{p.bookings !== 1 ? 's' : ''}</p>
                  </div>
                  <span className="text-xs font-heading font-extrabold text-[#19284D] whitespace-nowrap">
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
