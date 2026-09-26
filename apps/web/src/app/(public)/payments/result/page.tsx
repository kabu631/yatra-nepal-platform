'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { paymentsApi, ApiError } from '@/lib/api';

/**
 * Landing page for payment gateway callbacks (eSewa, Khalti, ConnectIPS, Stripe).
 *
 * eSewa returns:  ?data=<base64 JSON> (v2) or ?transaction_uuid=…
 * Khalti returns: ?pidx=…&status=…
 * Stripe returns: ?session_id=cs_…
 *
 * The paymentId is stored in localStorage before redirecting to the gateway; we then
 * call POST /payments/verify so the server confirms with the gateway — the redirect
 * parameters alone are never trusted.
 */
function PaymentResultContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, loading: authLoading } = useAuth();

  const [status, setStatus] = useState<'verifying' | 'success' | 'failed' | 'error'>('verifying');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      // Session ended while at the gateway: sign in, then come straight back here to verify.
      router.push(`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`);
      return;
    }

    const paymentId = localStorage.getItem('yatra_paymentId');
    if (!paymentId) {
      setStatus('error');
      setMessage('We could not find this payment session. If you were charged, your booking will show as confirmed in My Bookings shortly.');
      return;
    }

    // eSewa: transaction_uuid | Khalti: pidx | ConnectIPS: TXNID/txnId | Stripe: session_id
    let providerReference =
      searchParams.get('transaction_uuid') ??
      searchParams.get('pidx') ??
      searchParams.get('TXNID') ??
      searchParams.get('txnId') ??
      searchParams.get('session_id') ??
      searchParams.get('payment_intent') ??
      '';

    // eSewa v2 returns a base64-encoded JSON payload in `data`.
    const encodedData = searchParams.get('data');
    if (!providerReference && encodedData) {
      try {
        const decoded = JSON.parse(window.atob(encodedData)) as { transaction_uuid?: string };
        providerReference = decoded.transaction_uuid ?? '';
      } catch {
        setStatus('error');
        setMessage('The payment callback data is invalid.');
        return;
      }
    }

    if (!providerReference) {
      setStatus('error');
      setMessage('The payment provider did not return a reference, so we could not verify this payment.');
      return;
    }

    paymentsApi
      .verify({ paymentId, providerReference, data: encodedData ?? undefined }, token)
      .then((result) => {
        localStorage.removeItem('yatra_paymentId');
        if (result.status === 'SUCCESS') {
          setStatus('success');
          router.push('/bookings?verified=1');
        } else {
          setStatus('failed');
          setMessage(result.message ?? 'The payment was not completed.');
        }
      })
      .catch((e) => {
        setStatus('failed');
        setMessage(e instanceof ApiError ? e.message : 'We could not verify the payment.');
      });
    // Verify once, when the session is ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, token]);

  if (status === 'verifying' || status === 'success') {
    return (
      <div className="text-center" role="status">
        <span className="mx-auto block h-12 w-12 animate-spin border-2 border-sand-300 border-t-brand-500" aria-hidden="true" />
        <h1 className="mt-8 text-3xl font-extrabold text-navy-800">
          {status === 'success' ? 'Payment confirmed' : 'Confirming your payment…'}
        </h1>
        <p className="mt-3 text-sm text-navy-800/60">
          {status === 'success' ? 'Taking you to your bookings.' : 'We’re checking with the payment provider. Please don’t close this tab.'}
        </p>
      </div>
    );
  }

  return (
    <div className="text-center">
      <p className="eyebrow justify-center">{status === 'failed' ? 'Payment not completed' : 'Something went wrong'}</p>
      <h1 className="mt-5 text-3xl font-extrabold text-navy-800 sm:text-4xl">
        {status === 'failed' ? 'Your payment didn’t go through' : 'We couldn’t confirm this payment'}
      </h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-navy-800/65">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/bookings" className="btn btn-primary">My bookings</Link>
        <Link href="/contact?subject=Payment%20problem" className="btn btn-outline">Contact support</Link>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-sand-50 px-4 py-24">
      <div className="w-full max-w-xl">
        <Suspense fallback={<div className="h-48 skeleton" />}>
          <PaymentResultContent />
        </Suspense>
      </div>
    </div>
  );
}
