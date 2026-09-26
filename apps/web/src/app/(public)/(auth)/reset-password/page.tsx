'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ApiError } from '@/lib/api';
import FormAlert from '@/components/auth/form-alert';
import PasswordRules from '@/components/auth/password-rules';
import FieldError from '@/components/ui/field-error';
import { confirmPasswordError, passwordError } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const { errors, check, clear, invalid, formRef } = useValidation<'password' | 'confirm'>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!check({ password: passwordError(password), confirm: confirmPasswordError(password, confirm) })) return;
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data.message ?? 'Request failed');
      setStatus('done');
      setMessage(data.message ?? 'Your password has been updated.');
      setTimeout(() => router.push('/login'), 2500);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  if (!token) {
    return (
      <div className="space-y-5">
        <h1 className="text-4xl font-extrabold tracking-tight text-navy-800">Link expired or incomplete</h1>
        <p className="text-sm text-navy-800/60">Please use the full link from your email, or request a new one.</p>
        <Link href="/forgot-password" className="btn btn-primary">Request a new link</Link>
      </div>
    );
  }

  return (
    <>
      <p className="eyebrow">Account help</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-navy-800">Choose a new password</h1>
      {status === 'done' ? (
        <div className="mt-8 space-y-5">
          <FormAlert tone="success">{message} Taking you to sign in…</FormAlert>
          <Link href="/login" className="btn btn-outline w-full">Sign in now</Link>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          {status === 'error' && <FormAlert>{message}</FormAlert>}
          <div>
            <label htmlFor="reset-password" className="field-label">New password</label>
            <input id="reset-password" type="password" required maxLength={128} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); clear('password', 'confirm'); }} className="field" {...invalid('password', 'reset-password')} />
            <FieldError id="reset-password" message={errors.password} />
            <PasswordRules password={password} />
          </div>
          <div>
            <label htmlFor="reset-confirm" className="field-label">Confirm new password</label>
            <input id="reset-confirm" type="password" required maxLength={128} autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); clear('confirm'); }} className="field" {...invalid('confirm', 'reset-confirm')} />
            <FieldError id="reset-confirm" message={errors.confirm} />
          </div>
          <button type="submit" disabled={status === 'loading'} className="btn btn-primary w-full !py-4">
            {status === 'loading' ? 'Saving…' : 'Update password'}
          </button>
        </form>
      )}
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="h-96 skeleton" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
