'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { bookingsApi, type Booking, ApiError } from '@/lib/api';
import { formatPrice, formatDate } from '@/lib/format';

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  PENDING:    { label: 'Pending payment', color: 'bg-yellow-100 text-yellow-800' },
  CONFIRMED:  { label: 'Confirmed',        color: 'bg-green-100  text-green-800'  },
  CANCELLED:  { label: 'Cancelled',        color: 'bg-gray-100   text-gray-600'   },
  COMPLETED:  { label: 'Completed',        color: 'bg-blue-100   text-blue-800'   },
  REFUNDED:   { label: 'Refunded',         color: 'bg-purple-100 text-purple-800' },
};

export default function BookingDetailPage() {
  const { id }       = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router       = useRouter();
  const { user, token, loading: authLoading } = useAuth();

  const verified  = searchParams.get('verified') === '1';

  const [booking,  setBooking]  = useState<Booking | null>(null);
  const [error,    setError]    = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!token || !id) return;
    bookingsApi.getById(id, token)
      .then(setBooking)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load booking.'));
  }, [token, id]);

  async function handleCancel() {
    if (!token || !booking) return;
    setCancelling(true);
    try {
      const updated = await bookingsApi.cancel(booking.id, token);
      setBooking(updated);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Cancellation failed.');
    } finally {
      setCancelling(false);
    }
  }

  if (authLoading || (!booking && !error)) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-[#FF5B00] font-medium">{error}</p>
        <Link href="/bookings" className="mt-4 inline-block text-sm text-[#FF5B00] hover:underline">← My bookings</Link>
      </div>
    );
  }

  if (!booking) return null;

  const style = STATUS_STYLES[booking.status] ?? { label: booking.status, color: 'bg-gray-100 text-gray-600' };
  const canCancel = booking.status === 'PENDING' || booking.status === 'CONFIRMED';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      {/* Payment result banner */}
      {verified && booking.status === 'CONFIRMED' && (
        <div className="mb-6 px-5 py-4 bg-green-50 border border-green-200 rounded-none flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div>
            <p className="font-semibold text-green-800">Payment successful!</p>
            <p className="text-sm text-green-700">Your booking is confirmed. Have a great trip!</p>
          </div>
        </div>
      )}
      {verified && booking.status === 'CANCELLED' && (
        <div className="mb-6 px-5 py-4 bg-[#FFF4EE] border border-[#FF5B00]/30 rounded-none flex items-center gap-3">
          <span className="text-2xl">❌</span>
          <div>
            <p className="font-semibold text-red-800">Payment failed</p>
            <p className="text-sm text-red-700">Your booking was cancelled. Slots have been released.</p>
          </div>
        </div>
      )}

      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/bookings" className="text-sm text-gray-500 hover:text-[#FF5B00] mb-2 block">
            ← My bookings
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Booking details</h1>
          <p className="text-xs text-gray-400 mt-1">Ref: {booking.id}</p>
        </div>
        <span className={`text-xs font-semibold px-3 py-1.5 rounded-none ${style.color}`}>
          {style.label}
        </span>
      </div>

      <div className="bg-white rounded-none shadow-sm border border-gray-100 divide-y divide-gray-100">
        {/* Product */}
        <div className="p-5">
          <Link href={`/catalog/${booking.package.slug}`} className="text-lg font-semibold text-gray-900 hover:text-[#FF5B00] transition-colors">
            {booking.package.title}
          </Link>
          <p className="text-sm text-gray-500 mt-1">{booking.package.location}</p>
        </div>

        {/* Trip details */}
        <div className="p-5 grid sm:grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Departure</p>
            <p className="font-medium text-gray-800">{formatDate(booking.departure.startDate)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Return</p>
            <p className="font-medium text-gray-800">{formatDate(booking.departure.endDate)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Travelers</p>
            <p className="font-medium text-gray-800">{booking.numberOfTravelers}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Total paid</p>
            <p className="font-bold text-gray-900">{formatPrice(booking.totalAmount, booking.totalCurrency)}</p>
          </div>
        </div>

        {/* Contact */}
        <div className="p-5 text-sm">
          <p className="text-xs text-gray-400 mb-2">Contact details</p>
          <p className="text-gray-700">{booking.contactEmail}</p>
          <p className="text-gray-700">{booking.contactPhone}</p>
          {booking.notes && <p className="text-gray-500 mt-2 italic">{booking.notes}</p>}
        </div>

        {/* Actions */}
        {canCancel && (
          <div className="p-5">
            {error && (
              <p className="text-sm text-[#FF5B00] mb-3">{error}</p>
            )}
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="text-sm text-[#FF5B00] hover:text-[#e05000] font-medium disabled:opacity-60 transition-colors"
            >
              {cancelling ? 'Cancelling…' : 'Cancel this booking'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
