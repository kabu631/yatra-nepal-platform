'use client';

export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { paymentsApi, ApiError } from '@/lib/api';

/**
 * Landing page for all payment gateway callbacks (eSewa, Khalti, ConnectIPS).
 *
 * eSewa returns:  ?transaction_uuid=...&status=COMPLETE|PENDING|FAILED&...
 * Khalti returns: ?pidx=...&status=Completed|Pending|...&...
 *
 * We read the paymentId from localStorage (stored before redirecting to the gateway),
 * then call POST /payments/verify server-side — never trust the redirect params alone.
 */
function PaymentResultContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { token, loading: authLoading } = useAuth();

  const [status,  setStatus]  = useState<'verifying' | 'success' | 'failed' | 'error'>('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!token) { router.push('/login'); return; }

    const paymentId = localStorage.getItem('yatra_paymentId');
    if (!paymentId) {
      setStatus('error');
      setMessage('Payment session not found. Please try again from the catalog.');
      return;
    }

    // Determine providerReference from the callback URL
    // eSewa: transaction_uuid | Khalti: pidx | Stripe: payment_intent
    let providerReference =
      searchParams.get('transaction_uuid') ??
      searchParams.get('pidx') ??
      searchParams.get('TXNID') ??
      searchParams.get('txnId') ??
      searchParams.get('payment_intent') ??
      '';

    // eSewa v2 returns a base64-encoded JSON payload in `data`.
    const encodedData = searchParams.get('data');
    if (!providerReference && encodedData) {
      try {
        const decoded = JSON.parse(window.atob(encodedData)) as {
          transaction_uuid?: string;
        };
        providerReference = decoded.transaction_uuid ?? '';
      } catch {
        setStatus('error');
        setMessage('The payment callback data is invalid.');
        return;
      }
    }

    if (!providerReference) {
      setStatus('error');
      setMessage('No payment reference in callback. Cannot verify.');
      return;
    }

    paymentsApi
      .verify({ paymentId, providerReference, data: encodedData ?? undefined }, token)
      .then((result) => {
        localStorage.removeItem('yatra_paymentId');
        if (result.status === 'SUCCESS') {
          setStatus('success');
          // Extract bookingId from paymentId to redirect to booking detail
          // The booking id is stored in the payment record — we redirect to bookings list
          router.push(`/bookings?verified=1`);
        } else {
          setStatus('failed');
          setMessage(result.message ?? 'Payment was not successful.');
        }
      })
      .catch((e) => {
        setStatus('failed');
        setMessage(e instanceof ApiError ? e.message : 'Verification failed.');
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, token]);

  if (status === 'verifying') {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <div className="w-10 h-10 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin mx-auto mb-6" />
        <p className="text-gray-600 font-medium">Verifying your payment…</p>
        <p className="text-xs text-gray-400 mt-2">Do not close this tab</p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <p className="text-6xl mb-4">🎉</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment successful!</h1>
        <p className="text-gray-500 mb-8">Redirecting to your bookings…</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <p className="text-6xl mb-4">{status === 'failed' ? '❌' : '⚠️'}</p>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        {status === 'failed' ? 'Payment failed' : 'Something went wrong'}
      </h1>
      <p className="text-gray-500 mb-8">{message}</p>
      <div className="flex justify-center gap-3">
        <Link
          href="/bookings"
          className="px-5 py-2.5 bg-[#FF5B00] hover:bg-[#e05000] text-white font-semibold rounded-none text-sm transition-colors"
        >
          My bookings
        </Link>
        <Link
          href="/catalog"
          className="px-5 py-2.5 border border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded-none text-sm transition-colors"
        >
          Browse catalog
        </Link>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={(
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <p className="text-gray-600 font-medium">Loading payment result…</p>
      </div>
    )}>
      <PaymentResultContent />
    </Suspense>
  );
}
