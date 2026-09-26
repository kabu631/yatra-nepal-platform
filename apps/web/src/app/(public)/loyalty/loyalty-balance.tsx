'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface Transaction {
  id: string;
  points: number;
  description: string | null;
  createdAt: string;
}

/** Signed-in travellers see their live balance and history; guests see a sign-in prompt. */
export default function LoyaltyBalance() {
  const { user, token, loading } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/loyalty/my`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { balance: number; transactions: Transaction[] } | null) => {
        if (!d) return;
        setBalance(d.balance ?? 0);
        setHistory(d.transactions ?? []);
      })
      .catch(() => {});
  }, [token]);

  if (loading) return <div className="h-48 skeleton" />;

  if (!user) {
    return (
      <div className="bg-navy-800 p-8 text-white">
        <p className="eyebrow !text-brand-400">Your points</p>
        <p className="mt-3 text-2xl font-extrabold">Sign in to see your balance</p>
        <p className="mt-2 text-sm text-white/65">Every account earns points automatically — no sign-up forms, no fees.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/login?next=%2Floyalty" className="btn btn-primary">Sign in</Link>
          <Link href="/register?next=%2Floyalty" className="btn btn-ghost-light">Create account</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy-800 text-white">
      <div className="p-8">
        <p className="eyebrow !text-brand-400">Your points</p>
        <p className="mt-3 text-5xl font-extrabold tracking-tight">{balance === null ? '—' : balance.toLocaleString('en-US')}</p>
        <p className="mt-1 text-sm text-white/65">
          {balance ? <>Worth <strong className="text-white">NPR {balance.toLocaleString('en-IN')}</strong> off your next booking</> : 'Complete a trip to earn your first points'}
        </p>
      </div>
      {history.length > 0 && (
        <ul className="max-h-72 divide-y divide-white/10 overflow-y-auto border-t border-white/10 text-sm">
          {history.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 px-8 py-3">
              <span className="min-w-0">
                <span className="block truncate text-white/85">{t.description ?? (t.points > 0 ? 'Points earned' : 'Points redeemed')}</span>
                <span className="text-xs text-white/45">{new Date(t.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </span>
              <span className={`shrink-0 font-extrabold ${t.points > 0 ? 'text-emerald-300' : 'text-brand-400'}`}>
                {t.points > 0 ? '+' : ''}{t.points}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
