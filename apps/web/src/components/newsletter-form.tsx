'use client';

import { useState, type FormEvent } from 'react';
import { contactApi } from '@/lib/api';
import { emailError } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';
import FieldError from './ui/field-error';

/**
 * Newsletter sign-up. Subscriptions land in the admin contact inbox (subject
 * "Newsletter subscription") until a dedicated mailing-list provider is wired in.
 */
export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const { errors, check, clear, invalid, formRef } = useValidation<'email'>();

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    if (!check({ email: emailError(email) })) return;
    const address = email.trim();
    setStatus('sending');
    try {
      await contactApi.submit({
        name: 'Newsletter subscriber',
        email: address,
        subject: 'Newsletter subscription',
        message: `Please add ${address} to the travel newsletter.`,
      });
      setStatus('done');
      setEmail('');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'done') {
    return (
      <p className="flex items-center gap-3 border border-white/15 bg-white/5 px-5 py-4 text-sm font-semibold text-white" role="status">
        <span className="flex h-6 w-6 items-center justify-center bg-brand-500 text-xs" aria-hidden="true">✓</span>
        You&apos;re on the list — look out for our next dispatch from the mountains.
      </p>
    );
  }

  return (
    <form ref={formRef} onSubmit={subscribe} noValidate className="w-full" aria-label="Newsletter sign-up">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clear('email');
          }}
          placeholder="Your email address"
          className="min-w-0 flex-1 border border-white/15 bg-white/5 px-5 py-4 text-sm font-medium text-white placeholder-white/40 transition-colors focus:border-brand-500 focus:bg-white/10 focus:outline-none aria-[invalid=true]:border-red-400"
          {...invalid('email', 'newsletter-email')}
        />
        <button type="submit" disabled={status === 'sending'} className="btn btn-primary">
          {status === 'sending' ? 'Joining…' : 'Subscribe'}
        </button>
      </div>
      <FieldError id="newsletter-email" message={errors.email} tone="dark" />
      <p className={`mt-3 text-xs ${status === 'error' ? 'text-brand-400' : 'text-white/45'}`} role={status === 'error' ? 'alert' : undefined}>
        {status === 'error'
          ? 'That didn’t go through — please try again in a moment.'
          : 'Seasonal trekking windows, festival dates and member-only departures. No spam.'}
      </p>
    </form>
  );
}
