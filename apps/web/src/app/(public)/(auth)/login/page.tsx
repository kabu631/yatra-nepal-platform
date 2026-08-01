'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-9rem)] flex items-center justify-center px-4 py-16 bg-[#F5F7FA]">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-none shadow-xl border border-slate-200 p-8">
          <div className="mb-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-none bg-[#19284D] text-[#FF5B00] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              Authentication Portal
            </div>
            <h1 className="text-2xl font-heading font-bold text-[#19284D]">Welcome Back</h1>
            <p className="text-slate-500 text-xs mt-1">Sign in to your Yatra Nepal account</p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 bg-[#FFF4EE] border border-red-300 rounded-none text-red-800 text-xs font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                placeholder="admin@yatranepal.com"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-none text-xs font-semibold focus:outline-none focus:border-[#FF5B00] transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="password" className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Password
                </label>
                <Link href="/forgot-password" className="text-xs font-bold text-[#FF5B00] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-none text-xs font-semibold focus:outline-none focus:border-[#FF5B00] transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white py-3 rounded-none font-extrabold text-xs uppercase tracking-wider transition-colors shadow-xs cursor-pointer"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-[#FF5B00] font-extrabold hover:underline">
              Register free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
