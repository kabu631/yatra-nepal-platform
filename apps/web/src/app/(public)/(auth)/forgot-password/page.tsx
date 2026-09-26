'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ApiError } from '@/lib/api';
import FormAlert from '@/components/auth/form-alert';
import FieldError from '@/components/ui/field-error';
import { emailError } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');
  // The API only returns a token in development (no email provider needed to test).
  const [devToken, setDevToken] = useState('');
  const { errors, check, clear, invalid, formRef } = useValidation<'email'>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!check({ email: emailError(email) })) return;
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data.message ?? 'Request failed');
      setStatus('sent');
      setMessage(data.message);
      setDevToken(typeof data.resetToken === 'string' ? data.resetToken : '');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <>
      <p className="eyebrow">Account help</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-navy-800">Reset your password</h1>
      <p className="mt-2 text-sm text-navy-800/60">Enter the email you signed up with and we&apos;ll send you a reset link.</p>

      {status === 'sent' ? (
        <div className="mt-8 space-y-5">
          <FormAlert tone="success">{message}</FormAlert>
          {devToken && (
            <p className="border border-dashed border-sand-300 bg-white px-4 py-3 text-xs text-navy-800/70">
              Development only:{' '}
              <Link href={`/reset-password?token=${devToken}`} className="font-bold text-brand-600 underline">
                open the reset link
              </Link>
            </p>
          )}
          <Link href="/login" className="btn btn-outline w-full">Back to sign in</Link>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {status === 'error' && <FormAlert>{message}</FormAlert>}
          <div>
            <label htmlFor="forgot-email" className="field-label">Email address</label>
            <input id="forgot-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} className="field" placeholder="you@example.com" {...invalid('email', 'forgot-email')} />
            <FieldError id="forgot-email" message={errors.email} />
          </div>
          <button type="submit" disabled={status === 'loading'} className="btn btn-primary w-full !py-4">
            {status === 'loading' ? 'Sending…' : 'Send reset link'}
          </button>
          <p className="text-sm text-navy-800/60">
            Remembered it? <Link href="/login" className="font-extrabold text-brand-600 hover:underline">Sign in</Link>
          </p>
        </form>
      )}
    </>
  );
}
