'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import type { ReviewItem, ReviewPage } from '@/lib/api';
import { Stars } from './ui/rating';
import FieldError from './ui/field-error';
import { optionalText, requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const REVIEW_MAX = 3000;

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '·';
}

function ReviewCard({ review }: { review: ReviewItem }) {
  return (
    <article className="border border-sand-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-extrabold text-white">
            {initials(review.user.fullName)}
          </span>
          <div>
            <p className="text-sm font-bold text-navy-800">{review.user.fullName}</p>
            <p className="text-xs text-navy-800/45">
              {new Date(review.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </p>
          </div>
        </div>
        <Stars value={review.rating} />
      </div>
      {review.title && <h3 className="mt-4 text-base font-extrabold text-navy-800">{review.title}</h3>}
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-800/70">{review.body}</p>
    </article>
  );
}

export default function ReviewSection({ packageId, initial }: { packageId: string; initial: ReviewPage | null }) {
  const { user, token } = useAuth();
  const pathname = usePathname();

  const [reviews, setReviews] = useState<ReviewItem[]>(initial?.data ?? []);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const totalPages = initial?.meta.totalPages ?? 0;
  const total = initial?.meta.total ?? 0;
  const average = initial?.avgRating ?? null;

  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');
  const { errors, check, clear, invalid, formRef } = useValidation<'rating' | 'title' | 'body'>();

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await fetch(`${API}/reviews/package/${packageId}?page=${page + 1}&limit=6`);
      const data = (await res.json()) as ReviewPage;
      setReviews((prev) => [...prev, ...(data.data ?? [])]);
      setPage((p) => p + 1);
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    const valid = check({
      rating: rating >= 1 && rating <= 5 ? undefined : 'Choose a rating from 1 to 5 stars.',
      title: optionalText(title, 'the title', 120),
      body: requiredText(body, 'your review', { min: 10, max: REVIEW_MAX }),
    });
    if (!valid) return;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch(`${API}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ packageId, rating, title: title.trim() || undefined, body: body.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { message?: string }).message ?? 'Could not submit your review');
      setStatus('sent');
      setFormOpen(false);
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Could not submit your review');
    }
  }

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="scroll-mt-32">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Traveller reviews</p>
          <h2 id="reviews-heading" className="mt-3 text-2xl font-extrabold text-navy-800 sm:text-3xl">What travellers say</h2>
          {average !== null && total > 0 ? (
            <div className="mt-3 flex items-center gap-3">
              <span className="text-4xl font-extrabold tracking-tight text-navy-800">{average.toFixed(1)}</span>
              <div>
                <Stars value={average} className="h-4 w-4" />
                <p className="mt-1 text-xs text-navy-800/55">
                  {total} verified review{total === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-navy-800/55">No reviews yet — reviews come only from travellers who completed this trip.</p>
          )}
        </div>
        {user && status !== 'sent' && !formOpen && (
          <button type="button" onClick={() => setFormOpen(true)} className="btn btn-outline">
            Write a review
          </button>
        )}
        {!user && (
          <Link href={`/login?next=${encodeURIComponent(`${pathname}#reviews`)}`} className="text-xs font-extrabold uppercase tracking-[0.14em] text-navy-800 hover:text-brand-600">
            Sign in to review →
          </Link>
        )}
      </div>

      {status === 'sent' && (
        <p className="mt-6 border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800" role="status">
          Thank you! Your review will appear once our team has checked it.
        </p>
      )}

      {formOpen && (
        <form ref={formRef} onSubmit={submit} noValidate className="mt-6 space-y-4 border border-sand-200 bg-white p-5 sm:p-6">
          <fieldset>
            <legend className="field-label">Your rating</legend>
            <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    setRating(n);
                    clear('rating');
                  }}
                  onMouseEnter={() => setHover(n)}
                  aria-label={`${n} star${n === 1 ? '' : 's'}`}
                  aria-pressed={rating === n}
                  className="p-0.5"
                >
                  <svg viewBox="0 0 20 20" className={`h-8 w-8 transition-colors ${(hover || rating) >= n ? 'fill-gold-400' : 'fill-sand-300'}`} aria-hidden="true">
                    <path d="M10 1.6l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.9l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />
                  </svg>
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="review-title" className="field-label">Title (optional)</label>
            <input id="review-title" value={title} onChange={(e) => { setTitle(e.target.value); clear('title'); }} maxLength={120} className="field" placeholder="Sum it up in a few words" {...invalid('title', 'review-title')} />
            <FieldError id="review-title" message={errors.title} />
          </div>
          <div>
            <label htmlFor="review-body" className="field-label">Your review</label>
            <textarea
              id="review-body"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                clear('body');
              }}
              required
              minLength={10}
              maxLength={REVIEW_MAX}
              rows={5}
              className="field resize-y"
              placeholder="What stood out? Guides, views, food, pace…"
              {...invalid('body', 'review-body')}
            />
            <div className="flex items-start justify-between gap-4">
              <FieldError id="review-body" message={errors.body} />
              <p className="ml-auto mt-1.5 shrink-0 text-xs text-navy-800/40" aria-hidden="true">
                {body.trim().length < 10 ? `${10 - body.trim().length} more characters needed` : `${body.length.toLocaleString('en-IN')} / ${REVIEW_MAX.toLocaleString('en-IN')}`}
              </p>
            </div>
          </div>
          {status === 'error' && <p className="text-sm font-semibold text-brand-700" role="alert">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={status === 'sending'} className="btn btn-primary">
              {status === 'sending' ? 'Sending…' : 'Submit review'}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} className="btn text-navy-800/60 hover:text-navy-800">
              Cancel
            </button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </div>
      )}

      {page < totalPages && (
        <button type="button" onClick={loadMore} disabled={loadingMore} className="btn btn-outline mt-6">
          {loadingMore ? 'Loading…' : 'More reviews'}
        </button>
      )}
    </section>
  );
}
