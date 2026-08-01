'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function ForgotPasswordPage() {
  const [email,     setEmail]     = useState('');
  const [status,    setStatus]    = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');
  const [message,   setMessage]   = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setMessage('');

    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data.message ?? 'Request failed');
      setStatus('sent');
      setMessage(data.message);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-extrabold text-[#FF5B00] tracking-tight">Yatra Nepal</Link>
          <h1 className="mt-4 text-xl font-bold text-gray-900">Forgot your password?</h1>
          <p className="mt-1 text-sm text-gray-500">
            Enter your email and we&apos;ll send you a reset link.
          </p>
        </div>

        <div className="bg-white rounded-none shadow-sm border border-gray-100 p-8">
          {status === 'sent' ? (
            <div className="text-center space-y-4">
              <div className="text-5xl">📬</div>
              <p className="text-gray-700 font-medium">{message}</p>
              <p className="text-sm text-gray-500">Check your inbox and follow the link in the email.</p>
              <Link
                href="/login"
                className="block mt-4 text-sm text-[#FF5B00] hover:underline font-medium"
              >
                ← Back to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {status === 'error' && (
                <div className="bg-[#FFF4EE] border border-[#FF5B00]/30 text-red-700 text-sm px-4 py-3 rounded-lg">
                  {message}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
                />
              </div>

              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-semibold py-3 rounded-none transition-colors"
              >
                {status === 'loading' ? 'Sending…' : 'Send reset link'}
              </button>

              <p className="text-center text-sm text-gray-500">
                Remembered it?{' '}
                <Link href="/login" className="text-[#FF5B00] hover:underline font-medium">
                  Log in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
