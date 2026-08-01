'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { formatPrice } from '@/lib/format';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface Departure { startDate: string; endDate: string; totalSlots: number; bookedSlots: number }
interface WishlistPackage {
  id: string; title: string; slug: string; category: string; location: string;
  durationDays: number; priceAmount: number; priceCurrency: string;
  foreignPriceAmount: number | null; images: string[];
  departures: Departure[];
}
interface WishlistItem { id: string; createdAt: string; package: WishlistPackage }

const CAT_EMOJI: Record<string, string> = {
  TREKKING: '🥾', EXPEDITION: '⛰️', ADVENTURE: '🧗', TOUR_PACKAGE: '🗺️',
  TOUR_TRAVEL: '🚌', SPIRITUAL_CULTURAL: '🛕', HOTEL: '🏨', BUS: '🚍', FLIGHT: '✈️',
};

export default function WishlistPage() {
  const { user, token, loading: authLoading } = useAuth();
  const router  = useRouter();
  const [items,   setItems]   = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/wishlist`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setItems)
      .finally(() => setLoading(false));
  }, [token]);

  async function remove(packageId: string) {
    if (!token) return;
    await fetch(`${API}/wishlist/toggle`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body:    JSON.stringify({ packageId }),
    });
    setItems((prev) => prev.filter((i) => i.package.id !== packageId));
  }

  if (authLoading || loading) return (
    <div className="flex justify-center py-20">
      <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Saved packages</h1>
      <p className="text-sm text-gray-500 mb-8">
        {items.length === 0 ? 'You haven\'t saved anything yet.' : `${items.length} saved experience${items.length !== 1 ? 's' : ''}`}
      </p>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-5xl mb-4">♡</p>
          <p className="text-gray-500 mb-6">Browse tours and tap the heart to save them here.</p>
          <Link href="/catalog" className="bg-[#FF5B00] hover:bg-[#e05000] text-white font-semibold px-6 py-3 rounded-none transition-colors text-sm">
            Explore packages
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map(({ id, package: pkg }) => (
            <div key={id} className="group bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              <Link href={`/catalog/${pkg.slug}`} className="block">
                <div className="relative h-36 bg-gray-100">
                  {pkg.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={pkg.images[0]} alt={pkg.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-4xl">
                      {CAT_EMOJI[pkg.category] ?? '🌏'}
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="font-semibold text-gray-900 group-hover:text-[#FF5B00] transition-colors line-clamp-2 leading-snug mb-1">
                    {pkg.title}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-1 mb-3">
                    <span>📍</span>{pkg.location}
                  </p>
                  <p className="text-base font-bold text-gray-900">
                    {formatPrice(pkg.priceAmount, pkg.priceCurrency)}
                  </p>
                  <p className="text-xs text-gray-400">per person</p>
                </div>
              </Link>
              <div className="px-4 pb-4">
                <button
                  onClick={() => remove(pkg.id)}
                  className="w-full text-xs text-red-500 hover:text-[#e05000] font-medium py-1.5 hover:bg-[#FFF4EE] rounded-lg transition-colors"
                >
                  ♥ Remove from saved
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
