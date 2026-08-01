'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { bookingsApi, type Booking, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  PENDING:    { label: 'Pending payment', color: 'bg-yellow-100 text-yellow-800' },
  CONFIRMED:  { label: 'Confirmed',        color: 'bg-green-100  text-green-800'  },
  CANCELLED:  { label: 'Cancelled',        color: 'bg-gray-100   text-gray-500'   },
  COMPLETED:  { label: 'Completed',        color: 'bg-blue-100   text-blue-800'   },
  REFUNDED:   { label: 'Refunded',         color: 'bg-purple-100 text-purple-800' },
};

export default function MyBookingsPage() {
  const router = useRouter();
  const { user, token, loading: authLoading } = useAuth();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!token) return;
    bookingsApi.getMyBookings(token)
      .then(setBookings)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load bookings.'))
      .finally(() => setLoading(false));
  }, [token]);

  if (authLoading || loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My bookings</h1>

      {error && (
        <div className="mb-6 px-4 py-3 bg-[#FFF4EE] border border-[#FF5B00]/30 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-5xl mb-4">🗺️</p>
          <p className="text-lg font-semibold text-gray-700">No bookings yet</p>
          <p className="text-sm text-gray-500 mt-1">Your upcoming trips will appear here.</p>
          <Link
            href="/catalog"
            className="mt-6 inline-block bg-[#FF5B00] hover:bg-[#e05000] text-white font-semibold px-6 py-2.5 rounded-none transition-colors text-sm"
          >
            Explore tours
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const style = STATUS_STYLES[b.status] ?? { label: b.status, color: 'bg-gray-100 text-gray-500' };
            return (
              <Link
                key={b.id}
                href={`/bookings/${b.id}`}
                className="flex items-center justify-between bg-white rounded-none shadow-sm border border-gray-100 p-4 hover:shadow-md hover:border-[#FF5B00]/20 transition-all"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{b.package.title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {formatDate(b.departure.startDate)} · {b.numberOfTravelers} traveler{b.numberOfTravelers > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 ml-4 shrink-0">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-none ${style.color}`}>
                    {style.label}
                  </span>
                  <p className="text-sm font-bold text-gray-900">
                    {formatPrice(b.totalAmount, b.totalCurrency)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
