'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { formatDate } from '@/lib/format';
import { Stars } from '@/components/ui/rating';
import { AdminPageHeader, Alert, EmptyState, Icon, LoadingBlock } from '@/components/admin/ui';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  status: string;
  createdAt: string;
  user: { id: string; fullName: string; email: string };
  package: { id: string; title: string; slug: string };
}

export default function AdminReviewsPage() {
  const { token } = useAuth();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    fetch(`${API}/reviews/admin/pending?limit=50`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('load'))))
      .then((d) => {
        setReviews(d.data ?? []);
        setTotal(d.meta?.total ?? 0);
      })
      .catch(() => setError('Could not load reviews.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => load(), [load]);

  async function moderate(id: string, action: 'approve' | 'reject') {
    if (!token) return;
    setBusyId(id);
    setError('');
    try {
      const res = await fetch(`${API}/reviews/admin/${id}/moderate`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error();
      setReviews((list) => list.filter((r) => r.id !== id));
      setTotal((t) => Math.max(0, t - 1));
    } catch {
      setError('That didn’t go through — please try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="People"
        title="Reviews"
        description={
          loading
            ? 'Travellers’ reviews wait here until you approve them.'
            : `${total} waiting for approval · approved reviews appear on the listing and count towards its star rating.`
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading reviews" />
      ) : reviews.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState icon={<Icon name="reviews" className="h-7 w-7" />} title="All caught up" body="New reviews from travellers will appear here for moderation." />
        </div>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col border border-sand-200 bg-white shadow-card">
              <div className="flex-1 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.rating} className="h-4 w-4" />
                  <span className="text-xs font-semibold text-navy-800/45">{formatDate(r.createdAt)}</span>
                </div>
                {r.title && <p className="mt-3 text-base font-extrabold text-navy-800">{r.title}</p>}
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-800/75">{r.body}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-sand-100 pt-4 text-xs">
                  <span className="font-bold text-navy-800">{r.user.fullName}</span>
                  <a href={`mailto:${r.user.email}`} className="text-navy-800/50 hover:text-brand-600">
                    {r.user.email}
                  </a>
                  <a href={`/catalog/${r.package.slug}`} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 font-bold text-brand-600 hover:underline">
                    {r.package.title} <Icon name="external" className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
              <div className="flex gap-2 border-t border-sand-200 p-3">
                <button type="button" onClick={() => moderate(r.id, 'approve')} disabled={busyId === r.id} className="btn btn-sm flex-1 bg-emerald-600 text-white hover:bg-emerald-700">
                  {busyId === r.id ? '…' : 'Approve'}
                </button>
                <button type="button" onClick={() => moderate(r.id, 'reject')} disabled={busyId === r.id} className="btn btn-light btn-sm flex-1">
                  Reject
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
