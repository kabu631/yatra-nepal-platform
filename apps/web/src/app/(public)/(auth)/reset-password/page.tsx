'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ApiError } from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function ResetPasswordInner() {
  const router      = useRouter();
  const params      = useSearchParams();
  const token       = params.get('token') ?? '';

  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [status,    setStatus]    = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message,   setMessage]   = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setStatus('error');
      setMessage('Passwords do not match.');
      return;
    }
    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data.message ?? 'Request failed');
      setStatus('done');
      setMessage(data.message);
      setTimeout(() => router.push('/login'), 2500);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  if (!token) {
    return (
      <div className="text-center space-y-3">
        <p className="text-[#FF5B00] font-medium">Missing reset token.</p>
        <p className="text-sm text-gray-500">Please use the link from your email.</p>
        <Link href="/forgot-password" className="text-sm text-[#FF5B00] hover:underline">
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <>
      {status === 'done' ? (
        <div className="text-center space-y-4">
          <div className="text-5xl">✅</div>
          <p className="text-gray-700 font-medium">{message}</p>
          <p className="text-sm text-gray-500">Redirecting you to login…</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {status === 'error' && (
            <div className="bg-[#FFF4EE] border border-[#FF5B00]/30 text-red-700 text-sm px-4 py-3 rounded-lg">
              {message}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="At least 8 characters"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm new password</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              placeholder="Repeat your new password"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
            />
          </div>

          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-semibold py-3 rounded-none transition-colors"
          >
            {status === 'loading' ? 'Saving…' : 'Set new password'}
          </button>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-extrabold text-[#FF5B00] tracking-tight">Yatra Nepal</Link>
          <h1 className="mt-4 text-xl font-bold text-gray-900">Set a new password</h1>
          <p className="mt-1 text-sm text-gray-500">Choose a strong password you haven&apos;t used before.</p>
        </div>
        <div className="bg-white rounded-none shadow-sm border border-gray-100 p-8">
          <Suspense fallback={<div className="text-center text-gray-400 text-sm">Loading…</div>}>
            <ResetPasswordInner />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
