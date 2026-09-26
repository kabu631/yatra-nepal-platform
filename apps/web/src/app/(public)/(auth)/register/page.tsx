'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth, safeNextPath } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';
import FormAlert from '@/components/auth/form-alert';
import PasswordRules from '@/components/auth/password-rules';
import FieldError from '@/components/ui/field-error';
import { confirmPasswordError, emailError, passwordError, phoneError, requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

function RegisterForm() {
  const { register } = useAuth();
  const next = safeNextPath(useSearchParams().get('next'));

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { errors, check, clear, invalid, formRef } = useValidation<'fullName' | 'email' | 'phone' | 'password' | 'confirm'>();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const valid = check({
      fullName: requiredText(fullName, 'your full name', { min: 2, max: 100 }),
      email: emailError(email),
      phone: phoneError(phone, { required: false }),
      password: passwordError(password),
      confirm: confirmPasswordError(password, confirm),
    });
    if (!valid) return;
    setLoading(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), password, phone: phone.trim() || undefined }, next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Registration failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <>
      <p className="eyebrow">Join free</p>
      <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-navy-800">Create your account</h1>
      <p className="mt-2 text-sm text-navy-800/60">Book faster, save favourites and earn points on every trip.</p>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {error && <FormAlert>{error}</FormAlert>}
        <div>
          <label htmlFor="reg-name" className="field-label">Full name</label>
          <input id="reg-name" required minLength={2} maxLength={100} autoComplete="name" value={fullName} onChange={(e) => { setFullName(e.target.value); clear('fullName'); }} className="field" placeholder="As on your passport or ID" {...invalid('fullName', 'reg-name')} />
          <FieldError id="reg-name" message={errors.fullName} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="reg-email" className="field-label">Email</label>
            <input id="reg-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} className="field" placeholder="you@example.com" {...invalid('email', 'reg-email')} />
            <FieldError id="reg-email" message={errors.email} />
          </div>
          <div>
            <label htmlFor="reg-phone" className="field-label">Phone (optional)</label>
            <input id="reg-phone" type="tel" maxLength={20} autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); clear('phone'); }} className="field" placeholder="+977 98…" {...invalid('phone', 'reg-phone')} />
            <FieldError id="reg-phone" message={errors.phone} />
          </div>
        </div>
        <div>
          <label htmlFor="reg-password" className="field-label">Password</label>
          <input id="reg-password" type="password" required maxLength={128} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); clear('password', 'confirm'); }} className="field" {...invalid('password', 'reg-password')} />
          <FieldError id="reg-password" message={errors.password} />
          <PasswordRules password={password} />
        </div>
        <div>
          <label htmlFor="reg-confirm" className="field-label">Confirm password</label>
          <input id="reg-confirm" type="password" required maxLength={128} autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); clear('confirm'); }} className="field" {...invalid('confirm', 'reg-confirm')} />
          <FieldError id="reg-confirm" message={errors.confirm} />
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary w-full !py-4">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-xs leading-relaxed text-navy-800/50">
          By creating an account you agree to our <Link href="/terms" className="underline hover:text-brand-600">terms</Link> and{' '}
          <Link href="/privacy" className="underline hover:text-brand-600">privacy policy</Link>.
        </p>
      </form>

      <p className="mt-8 text-sm text-navy-800/60">
        Already have an account?{' '}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-extrabold text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="h-[36rem] skeleton" />}>
      <RegisterForm />
    </Suspense>
  );
}
