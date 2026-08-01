'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface ReviewUser { id: string; fullName: string }
interface ReviewItem {
  id:        string;
  rating:    number;
  title:     string | null;
  body:      string;
  createdAt: string;
  user:      ReviewUser;
}
interface ReviewMeta { total: number; page: number; totalPages: number }

function Stars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'text-xl' : 'text-sm';
  return (
    <span className={cls} aria-label={`${rating} out of 5 stars`}>
      {[1,2,3,4,5].map((s) => (
        <span key={s} className={s <= rating ? 'text-yellow-400' : 'text-gray-200'}>â˜…</span>
      ))}
    </span>
  );
}

function ReviewCard({ review }: { review: ReviewItem }) {
  return (
    <div className="bg-white rounded-none border border-gray-100 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="font-semibold text-gray-900 text-sm">{review.user.fullName}</p>
          {review.title && <p className="text-gray-700 font-medium text-sm mt-0.5">{review.title}</p>}
        </div>
        <Stars rating={review.rating} />
      </div>
      <p className="text-gray-600 text-sm leading-relaxed">{review.body}</p>
      <p className="text-xs text-gray-400 mt-3">
        {new Date(review.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
      </p>
    </div>
  );
}

export default function ReviewSection({ packageId }: { packageId: string }) {
  const { user, token } = useAuth();

  const [reviews,    setReviews]    = useState<ReviewItem[]>([]);
  const [meta,       setMeta]       = useState<ReviewMeta | null>(null);
  const [avgRating,  setAvgRating]  = useState<number | null>(null);
  const [page,       setPage]       = useState(1);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [submitted,  setSubmitted]  = useState(false);

  const [rating,     setRating]     = useState(5);
  const [title,      setTitle]      = useState('');
  const [body,       setBody]       = useState('');
  const [formStatus, setFormStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [formError,  setFormError]  = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/reviews/package/${packageId}?page=${page}&limit=6`)
      .then((r) => r.json())
      .then((d) => {
        setReviews(d.data ?? []);
        setMeta(d.meta);
        setAvgRating(d.avgRating ?? null);
      })
      .finally(() => setLoading(false));
  }, [packageId, page]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setFormStatus('loading');
    setFormError('');

    try {
      const res = await fetch(`${API}/reviews`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ packageId, rating, title: title || undefined, body }),
      });
      const data = await res.json();
      if (!res.ok) throw new ApiError(res.status, data.message ?? 'Failed to submit review');
      setSubmitted(true);
      setShowForm(false);
    } catch (err) {
      setFormStatus('error');
      setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setFormStatus('idle');
    }
  }

  return (
    <div className="border-t border-gray-100 bg-white py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900">
              Traveller reviews
              {meta && meta.total > 0 && (
                <span className="text-gray-400 font-normal text-base ml-2">({meta.total})</span>
              )}
            </h2>
            {avgRating !== null && (
              <div className="flex items-center gap-2 mt-1">
                <Stars rating={Math.round(avgRating)} size="lg" />
                <span className="text-gray-600 font-semibold">{avgRating.toFixed(1)}</span>
              </div>
            )}
          </div>

          {user && !submitted && !showForm && (
            <button
              onClick={() => setShowForm(true)}
              className="bg-[#FF5B00] hover:bg-[#e05000] text-white text-sm font-semibold px-4 py-2 rounded-none transition-colors"
            >
              Write a review
            </button>
          )}
        </div>

        {/* Submitted confirmation */}
        {submitted && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-none">
            Thank you! Your review has been submitted and will appear after moderation.
          </div>
        )}

        {/* Review form */}
        {showForm && !submitted && (
          <form onSubmit={handleSubmit} className="bg-gray-50 rounded-none border border-gray-100 p-5 mb-8 space-y-4">
            <h3 className="font-semibold text-gray-900">Your review</h3>

            {formStatus === 'error' && (
              <div className="bg-[#FFF4EE] border border-[#FF5B00]/30 text-red-700 text-sm px-4 py-3 rounded-lg">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
              <div className="flex gap-1">
                {[1,2,3,4,5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className={`text-2xl transition-colors ${s <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'}`}
                  >
                    â˜…
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Amazing experience!"
                className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your review</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                minLength={10}
                rows={4}
                placeholder="Tell other travellers about your experience..."
                className="w-full px-3 py-2 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={formStatus === 'loading'}
                className="bg-[#FF5B00] hover:bg-[#e05000] disabled:opacity-60 text-white font-semibold px-5 py-2.5 rounded-none text-sm transition-colors"
              >
                {formStatus === 'loading' ? 'Submittingâ€¦' : 'Submit review'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-700 font-medium text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Review list */}
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-7 h-7 border-4 border-[#FF5B00]/30 border-t-[#FF5B00] rounded-none animate-spin" />
          </div>
        ) : reviews.length === 0 ? (
          <p className="text-gray-400 text-sm py-6 text-center">
            No reviews yet. Be the first to share your experience!
          </p>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
            </div>

            {meta && meta.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                {page > 1 && (
                  <button
                    onClick={() => setPage(page - 1)}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                  >
                    â† Prev
                  </button>
                )}
                {page < meta.totalPages && (
                  <button
                    onClick={() => setPage(page + 1)}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                  >
                    Next â†’
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {!user && (
          <p className="text-center text-sm text-gray-500 mt-4">
            <a href="/login" className="text-[#FF5B00] hover:underline font-medium">Log in</a> to leave a review.
          </p>
        )}
      </div>
    </div>
  );
}