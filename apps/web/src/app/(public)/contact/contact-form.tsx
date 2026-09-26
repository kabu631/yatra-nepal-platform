'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { contactApi, ApiError } from '@/lib/api';
import FieldError from '@/components/ui/field-error';
import { emailError, requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const MESSAGE_MAX = 5000;

const TOPICS = ['Booking question', 'Custom or private trip', 'Group booking', 'Partner with us', 'Something else'];

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const { errors, check, clear, invalid, formRef } = useValidation<'name' | 'email' | 'subject' | 'message'>();

  // Links around the site pre-fill the topic, e.g. /contact?subject=Question%20about%20EBC
  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get('subject');
    if (preset) setSubject(preset.slice(0, 200));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const valid = check({
      name: requiredText(name, 'your name', { min: 2, max: 120 }),
      email: emailError(email),
      subject: requiredText(subject, 'a subject', { min: 3, max: 200 }),
      message: requiredText(message, 'your message', { min: 10, max: MESSAGE_MAX }),
    });
    if (!valid) return;
    setStatus('sending');
    setError('');
    try {
      await contactApi.submit({ name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim() });
      setStatus('sent');
    } catch (err) {
      setStatus('error');
      setError(err instanceof ApiError ? err.message : 'Your message could not be sent. Please try again.');
    }
  }

  if (status === 'sent') {
    return (
      <div className="border border-emerald-200 bg-emerald-50 p-8" role="status">
        <p className="font-display text-3xl italic text-emerald-800">Dhanyabad!</p>
        <p className="mt-3 text-sm leading-relaxed text-emerald-900/80">
          Your message is with our team. We usually reply within one working day — often much sooner.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus('idle');
            setMessage('');
          }}
          className="btn btn-outline mt-6"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-5 border border-sand-200 bg-white p-6 shadow-card sm:p-8">
      {status === 'error' && (
        <p role="alert" className="border border-brand-500/30 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
          {error}
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">Your name</label>
          <input id="contact-name" required maxLength={120} autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); clear('name'); }} className="field" {...invalid('name', 'contact-name')} />
          <FieldError id="contact-name" message={errors.name} />
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">Email</label>
          <input id="contact-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); clear('email'); }} className="field" {...invalid('email', 'contact-email')} />
          <FieldError id="contact-email" message={errors.email} />
        </div>
      </div>
      <fieldset>
        <legend className="field-label">Topic</legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setSubject(t);
                clear('subject');
              }}
              aria-pressed={subject === t}
              className={`border px-3 py-1.5 text-xs font-bold transition-colors ${
                subject === t ? 'border-navy-800 bg-navy-800 text-white' : 'border-sand-300 text-navy-800/70 hover:border-navy-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input id="contact-subject" aria-label="Subject" required maxLength={200} value={subject} onChange={(e) => { setSubject(e.target.value); clear('subject'); }} className="field mt-3" {...invalid('subject', 'contact-subject')} />
        <FieldError id="contact-subject" message={errors.subject} />
      </fieldset>
      <div>
        <label htmlFor="contact-message" className="field-label">Message</label>
        <textarea
          id="contact-message"
          required
          maxLength={MESSAGE_MAX}
          rows={6}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            clear('message');
          }}
          placeholder="Dates, group size, the trip you have in mind…"
          className="field resize-y"
          {...invalid('message', 'contact-message')}
        />
        <div className="flex items-start justify-between gap-4">
          <FieldError id="contact-message" message={errors.message} />
          <p className="ml-auto mt-1.5 shrink-0 text-xs text-navy-800/40" aria-hidden="true">
            {message.length.toLocaleString('en-IN')} / {MESSAGE_MAX.toLocaleString('en-IN')}
          </p>
        </div>
      </div>
      <button type="submit" disabled={status === 'sending'} className="btn btn-primary w-full !py-4 sm:w-auto">
        {status === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
