'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { blogAdminApi, ApiError, type BlogPost } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { AdminPageHeader, Alert, Badge, EmptyState, Icon, LoadingBlock } from '@/components/admin/ui';

export default function AdminBlogPage() {
  const { token } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');

  useEffect(() => {
    if (!token) return;
    blogAdminApi
      .list(token)
      .then(setPosts)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load posts.'))
      .finally(() => setLoading(false));
  }, [token]);

  async function remove(p: BlogPost) {
    if (!token || !confirm(`Delete “${p.title}”? This can’t be undone.`)) return;
    try {
      await blogAdminApi.remove(p.id, token);
      setPosts((list) => list.filter((x) => x.id !== p.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not delete that post.');
    }
  }

  async function toggle(p: BlogPost) {
    if (!token) return;
    try {
      const updated = await blogAdminApi.update(p.id, { isPublished: !p.isPublished }, token);
      setPosts((list) => list.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not update that post.');
    }
  }

  const counts = { all: posts.length, published: posts.filter((p) => p.isPublished).length, draft: posts.filter((p) => !p.isPublished).length };
  const visible = useMemo(
    () => posts.filter((p) => filter === 'all' || (filter === 'published' ? p.isPublished : !p.isPublished)),
    [posts, filter],
  );

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content"
        title="Journal"
        description="Travel stories, guides and news. Published posts appear on the Journal page and the home page."
        actions={
          <Link href="/admin/blog/new" className="btn btn-primary btn-sm">
            <Icon name="plus" className="h-4 w-4" strokeWidth={2.4} /> New post
          </Link>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="mb-5 flex w-fit border border-sand-300 bg-white p-0.5" role="tablist" aria-label="Filter posts">
        {(['all', 'published', 'draft'] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.12em] ${filter === f ? 'bg-navy-800 text-white' : 'text-navy-800/55 hover:text-navy-800'}`}
          >
            {f === 'all' ? 'All' : f === 'published' ? 'Published' : 'Drafts'} <span className="tabular-nums opacity-60">{counts[f]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingBlock label="Loading posts" />
      ) : visible.length === 0 ? (
        <div className="border border-sand-200 bg-white shadow-card">
          <EmptyState
            icon={<Icon name="blog" className="h-7 w-7" />}
            title={posts.length ? 'Nothing here' : 'No posts yet'}
            body={posts.length ? 'Try another filter.' : 'Share a trek report, a festival guide or practical tips — it helps travellers and search engines find you.'}
            action={
              !posts.length && (
                <Link href="/admin/blog/new" className="btn btn-primary btn-sm">
                  Write the first post
                </Link>
              )
            }
          />
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visible.map((p) => (
            <li key={p.id} className="group flex flex-col border border-sand-200 bg-white shadow-card">
              <Link href={`/admin/blog/${p.id}/edit`} className="relative block aspect-[16/9] overflow-hidden bg-sand-100">
                {p.featuredImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.featuredImage} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                ) : (
                  <span className="flex h-full items-center justify-center text-navy-800/25">
                    <Icon name="hero" className="h-8 w-8" />
                  </span>
                )}
                <span className="absolute left-3 top-3">
                  <Badge tone={p.isPublished ? 'success' : 'warning'}>{p.isPublished ? 'Published' : 'Draft'}</Badge>
                </span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">{p.category ?? 'Uncategorised'}</p>
                <Link href={`/admin/blog/${p.id}/edit`} className="mt-1.5 line-clamp-2 text-base font-extrabold leading-snug text-navy-800 hover:text-brand-600">
                  {p.title}
                </Link>
                {p.excerpt && <p className="mt-2 line-clamp-2 text-sm text-navy-800/55">{p.excerpt}</p>}
                <p className="mt-auto pt-4 text-xs text-navy-800/45">
                  {p.author.fullName} · {formatDate(p.publishedAt ?? p.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 border-t border-sand-200 p-3">
                <Link href={`/admin/blog/${p.id}/edit`} className="btn btn-dark btn-sm !px-3 !py-2">
                  Edit
                </Link>
                <button type="button" onClick={() => toggle(p)} className="btn btn-light btn-sm !px-3 !py-2">
                  {p.isPublished ? 'Unpublish' : 'Publish'}
                </button>
                {p.isPublished && (
                  <Link href={`/blog/${p.slug}`} target="_blank" className="flex h-9 w-9 items-center justify-center text-navy-800/50 hover:bg-sand-100 hover:text-navy-800" aria-label="View on the website" title="View on the website">
                    <Icon name="external" className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => remove(p)}
                  className="ml-auto flex h-9 w-9 items-center justify-center text-navy-800/40 hover:bg-red-50 hover:text-red-700"
                  aria-label={`Delete ${p.title}`}
                  title="Delete"
                >
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
