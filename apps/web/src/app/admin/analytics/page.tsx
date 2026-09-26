'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { adminApi, ApiError, type AdminAnalytics } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { categoryInfo } from '@/lib/categories';
import { AdminPageHeader, Alert, EmptyState, Icon, LoadingBlock, Panel, StatCard } from '@/components/admin/ui';

type Currency = 'NPR' | 'USD';
type Metric = 'revenue' | 'bookings';

/** The 12 "YYYY-MM" keys starting at `from`, so empty months still get a bar. */
function monthKeys(from: string): string[] {
  const [y, m] = from.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    return d.toISOString().slice(0, 7);
  });
}

function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
}

function Toggle<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex border border-sand-300 bg-white p-0.5" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] transition-colors ${
            value === o.value ? 'bg-navy-800 text-white' : 'text-navy-800/55 hover:text-navy-800'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [error, setError] = useState('');
  const [currency, setCurrency] = useState<Currency>('NPR');
  const [metric, setMetric] = useState<Metric>('revenue');

  useEffect(() => {
    if (!token) return;
    adminApi
      .analytics(token)
      .then(setData)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load analytics.'));
  }, [token]);

  const view = useMemo(() => {
    if (!data) return null;
    const monthly = monthKeys(data.from).map((key) => {
      const row = data.monthly.find((r) => r.month === key && r.currency === currency);
      return { key, revenue: row?.revenue ?? 0, bookings: row?.bookings ?? 0 };
    });
    const byCategory = data.byCategory.filter((r) => r.currency === currency);
    const top = data.topPackages.filter((r) => r.currency === currency).slice(0, 10);
    const revenue = monthly.reduce((s, r) => s + r.revenue, 0);
    const bookings = monthly.reduce((s, r) => s + r.bookings, 0);
    const best = monthly.reduce((a, b) => (b.revenue > a.revenue ? b : a), monthly[0]);
    return { monthly, byCategory, top, revenue, bookings, best, average: bookings ? Math.round(revenue / bookings) : 0 };
  }, [data, currency]);

  const header = (
    <AdminPageHeader
      eyebrow="Performance"
      title="Analytics"
      description="Confirmed and completed bookings over the last 12 months. Each currency is reported separately."
      actions={
        <Toggle
          label="Currency"
          value={currency}
          onChange={setCurrency}
          options={[
            { value: 'NPR', label: 'NPR' },
            { value: 'USD', label: 'USD' },
          ]}
        />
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
  if (!view) {
    return (
      <>
        {header}
        <LoadingBlock label="Crunching numbers" />
      </>
    );
  }

  const max = Math.max(...view.monthly.map((m) => m[metric]), 1);
  const catMax = Math.max(...view.byCategory.map((c) => c.revenue), 1);

  return (
    <div>
      {header}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="brand" label={`12-month revenue · ${currency}`} value={formatPrice(view.revenue, currency)} icon={<Icon name="money" />} />
        <StatCard tone="navy" label="Paid bookings" value={view.bookings} icon={<Icon name="bookings" />} />
        <StatCard label="Average booking" value={formatPrice(view.average, currency)} icon={<Icon name="percent" />} />
        <StatCard
          label="Best month"
          value={view.best.revenue ? monthLabel(view.best.key) : '—'}
          hint={view.best.revenue ? formatPrice(view.best.revenue, currency) : 'No paid bookings yet'}
          icon={<Icon name="analytics" />}
        />
      </div>

      <Panel
        className="mt-6"
        title="Month by month"
        description={metric === 'revenue' ? `Revenue in ${currency}` : 'Number of paid bookings'}
        action={
          <Toggle
            label="Metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'revenue', label: 'Revenue' },
              { value: 'bookings', label: 'Bookings' },
            ]}
          />
        }
      >
        {view.bookings === 0 ? (
          <EmptyState
            icon={<Icon name="analytics" className="h-7 w-7" />}
            title={`No ${currency} bookings in the last 12 months`}
            body="The chart fills in as bookings are confirmed."
          />
        ) : (
          <div className="flex h-64 items-end gap-1.5 sm:gap-3" role="img" aria-label={`Monthly ${metric} chart`}>
            {view.monthly.map((m) => {
              const value = m[metric];
              const pct = (value / max) * 100;
              return (
                <div key={m.key} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap bg-navy-800 px-2 py-1 text-[10px] font-extrabold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {metric === 'revenue' ? formatPrice(value, currency) : `${value} booking${value === 1 ? '' : 's'}`}
                  </div>
                  <div
                    className={`w-full transition-[height] duration-700 ${metric === 'revenue' ? 'bg-brand-500 group-hover:bg-brand-600' : 'bg-navy-700 group-hover:bg-navy-800'}`}
                    style={{ height: `${pct}%`, minHeight: value ? 4 : 1 }}
                  />
                  <span className="mt-2 text-center text-[10px] font-bold uppercase tracking-[0.1em] text-navy-800/45">{monthLabel(m.key)}</span>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Revenue by type" description={`All time · ${currency}`}>
          {view.byCategory.length === 0 ? (
            <p className="py-8 text-center text-sm text-navy-800/45">Nothing to show yet.</p>
          ) : (
            <ul className="space-y-5">
              {view.byCategory.map((r) => (
                <li key={r.category}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-bold text-navy-800">{categoryInfo(r.category).plural}</span>
                    <span className="font-extrabold tabular-nums text-navy-800">{formatPrice(r.revenue, currency)}</span>
                  </div>
                  <div className="h-2 bg-sand-200">
                    <div className="h-full bg-brand-500" style={{ width: `${(r.revenue / catMax) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] font-semibold text-navy-800/45">
                    {r.bookings} booking{r.bookings === 1 ? '' : 's'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Top earners" description={`All time · ${currency}`} bodyClassName="">
          {view.top.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-navy-800/45">Nothing to show yet.</p>
          ) : (
            <ol className="divide-y divide-sand-100">
              {view.top.map((p, i) => (
                <li key={p.id} className="flex items-center gap-4 px-5 py-3 sm:px-6">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center text-xs font-extrabold ${
                      i === 0 ? 'bg-brand-500 text-white' : 'bg-sand-100 text-navy-800/60'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-navy-800">{p.title}</span>
                    <span className="text-[11px] font-semibold text-navy-800/45">
                      {categoryInfo(p.category).label} · {p.bookings} booking{p.bookings === 1 ? '' : 's'}
                    </span>
                  </span>
                  <span className="whitespace-nowrap text-sm font-extrabold tabular-nums text-navy-800">{formatPrice(p.revenue, currency)}</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
