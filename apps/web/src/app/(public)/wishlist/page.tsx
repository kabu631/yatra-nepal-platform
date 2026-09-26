'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { categoryInfo } from '@/lib/categories';
import AccountShell from '@/components/account-shell';
import SmartImage from '@/components/ui/smart-image';
import Price from '@/components/ui/price';
import { BrandMark } from '@/components/brand/logo';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface WishlistPackage {
  id: string;
  title: string;
  slug: string;
  category: string;
  location: string;
  durationDays: number;
  priceAmount: number;
  priceCurrency: string;
  foreignPriceAmount: number | null;
  images: string[];
}
interface WishlistItem {
  id: string;
  createdAt: string;
  package: WishlistPackage;
}

export default function WishlistPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/wishlist`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(setItems)
      .catch(() => setError('Could not load your wishlist.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function remove(packageId: string) {
    if (!token) return;
    const previous = items;
    setItems((prev) => prev.filter((i) => i.package.id !== packageId)); // optimistic
    const res = await fetch(`${API}/wishlist/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ packageId }),
    }).catch(() => null);
    if (!res?.ok) setItems(previous);
  }

  return (
    <AccountShell title="Wishlist" subtitle={loading ? ' ' : `${items.length} saved trip${items.length === 1 ? '' : 's'}`}>
      {error && <p role="alert" className="mb-6 border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">{error}</p>}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-80 skeleton" />)}</div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-sand-300 bg-white px-6 py-16 text-center">
          <p className="font-display text-3xl italic text-brand-500">Nothing saved yet</p>
          <p className="mx-auto mt-3 max-w-sm text-sm text-navy-800/60">Tap the heart on any trip to keep it here while you plan.</p>
          <Link href="/catalog" className="btn btn-primary mt-6">Explore trips</Link>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ id, package: pkg }) => (
            <li key={id} className="zoom-parent group relative flex flex-col bg-white shadow-card">
              <div className="relative aspect-[4/3] overflow-hidden bg-navy-800">
                {pkg.images[0] ? (
                  <SmartImage src={pkg.images[0]} alt={pkg.title} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="zoom-img object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center"><BrandMark className="h-12 w-12 opacity-60" /></div>
                )}
                <span className="absolute left-4 top-4 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800">
                  {categoryInfo(pkg.category).label}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">{pkg.location}</p>
                <h2 className="mt-1 text-lg font-extrabold leading-snug text-navy-800">
                  <Link href={`/catalog/${pkg.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand-600">{pkg.title}</Link>
                </h2>
                <div className="mt-auto flex items-end justify-between pt-4">
                  <p className="text-lg font-extrabold text-navy-800">
                    <Price local={pkg.priceAmount} localCurrency={pkg.priceCurrency} foreign={pkg.foreignPriceAmount} />
                  </p>
                  <button type="button" onClick={() => remove(pkg.id)} className="relative z-10 text-xs font-bold text-navy-800/50 hover:text-brand-600">
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
