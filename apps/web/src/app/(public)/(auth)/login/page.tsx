'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth, safeNextPath } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';
import FormAlert from '@/components/auth/form-alert';
import FieldError from '@/components/ui/field-error';
import { emailError } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

function LoginForm() {
  const { login } = useAuth();
  const next = safeNextPath(useSearchParams().get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { errors, check, clear, invalid, formRef } = useValidation<'email' | 'password'>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!check({ email: emailError(email), password: password ? undefined : 'Enter your password.' })) return;
    setLoading(true);
    try {
      await login(email.trim(), password, next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-navy-800">Sign in</h1>
      <p className="mt-2 text-sm text-navy-800/60">
        {next?.startsWith('/bookings/new') ? 'Sign in to finish your booking — your selection is saved.' : 'Access your bookings, wishlist and rewards.'}
      </p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {error && <FormAlert>{error}</FormAlert>}
        <div>
          <label htmlFor="login-email" className="field-label">Email address</label>
          <input id="login-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} className="field" placeholder="you@example.com" {...invalid('email', 'login-email')} />
          <FieldError id="login-email" message={errors.email} />
        </div>
        <div>
          <span className="flex items-center justify-between">
            <label htmlFor="login-password" className="field-label">Password</label>
            <Link href="/forgot-password" className="mb-1.5 text-xs font-bold text-brand-600 hover:underline">
              Forgot password?
            </Link>
          </span>
          <span className="relative block">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              maxLength={128}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clear('password');
              }}
              className="field pr-16"
              placeholder="••••••••"
              {...invalid('password', 'login-password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-navy-800/50 hover:text-navy-800"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
          <FieldError id="login-password" message={errors.password} />
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary w-full !py-4">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-8 text-sm text-navy-800/60">
        New to Yatra Nepal?{' '}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="font-extrabold text-brand-600 hover:underline">
          Create a free account
        </Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-96 skeleton" />}>
      <LoginForm />
    </Suspense>
  );
}
