'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface ReviewItem {
  id:        string;
  rating:    number;
  title:     string | null;
  body:      string;
  status:    string;
  createdAt: string;
  user:      { id: string; fullName: string; email: string };
  package:   { id: string; title: string; slug: string };
}

function Stars({ rating }: { rating: number }) {
  return (
    <span>
      {[1,2,3,4,5].map((s) => (
        <span key={s} className={s <= rating ? 'text-yellow-400' : 'text-gray-200'}>★</span>
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const { token }                = useAuth();
  const [reviews,  setReviews]   = useState<ReviewItem[]>([]);
  const [total,    setTotal]     = useState(0);
  const [loading,  setLoading]   = useState(true);
  const [error,    setError]     = useState('');
  const [actioning, setActioning] = useState<string | null>(null);

  function load() {
    if (!token) return;
    setLoading(true);
    fetch(`${API}/reviews/admin/pending?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => { setReviews(d.data ?? []); setTotal(d.meta?.total ?? 0); })
      .catch(() => setError('Failed to load reviews'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function moderate(id: string, action: 'approve' | 'reject') {
    if (!token) return;
    setActioning(id);
    try {
      const res = await fetch(`${API}/reviews/admin/${id}/moderate`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body:    JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error('Failed');
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setTotal((t) => t - 1);
    } catch {
      alert('Action failed. Please try again.');
    } finally {
      setActioning(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Review Moderation</h1>
        <p className="text-sm text-gray-500 mt-1">
          {loading ? 'Loading…' : `${total} pending review${total !== 1 ? 's' : ''}`}
        </p>
      </div>

      {error && <p className="text-red-600">{error}</p>}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-4 border-red-200 border-t-red-600 rounded-none animate-spin" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">✅</p>
          <p>No pending reviews — all caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="bg-white rounded-none border border-gray-100 shadow-sm p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <Stars rating={r.rating} />
                    <span className="text-xs text-gray-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {r.title && <p className="font-semibold text-gray-900 mb-1">{r.title}</p>}
                  <p className="text-gray-700 text-sm leading-relaxed">{r.body}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500">
                    <span>
                      👤 <span className="font-medium">{r.user.fullName}</span> ({r.user.email})
                    </span>
                    <span>
                      📦 <a href={`/catalog/${r.package.slug}`} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline">
                        {r.package.title}
                      </a>
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => moderate(r.id, 'approve')}
                    disabled={actioning === r.id}
                    className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-none transition-colors"
                  >
                    {actioning === r.id ? '…' : 'Approve'}
                  </button>
                  <button
                    onClick={() => moderate(r.id, 'reject')}
                    disabled={actioning === r.id}
                    className="bg-red-100 hover:bg-red-200 disabled:opacity-60 text-red-700 text-sm font-semibold px-4 py-2 rounded-none transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
