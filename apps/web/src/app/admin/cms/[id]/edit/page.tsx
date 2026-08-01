'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cmsAdminApi, type CmsPage } from '@/lib/api';

export default function EditCmsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [form, setForm] = useState<Partial<CmsPage>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    cmsAdminApi.getById(id, token).then((p) => { setForm(p); setLoading(false); });
  }, [id, token]);

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      await cmsAdminApi.update(id, { slug: form.slug, title: form.title, content: form.content, isPublished: form.isPublished }, token);
      router.push('/admin/cms');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">Loading&hellip;</div>;

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Edit CMS Page</h1>
        <p className="text-sm text-gray-500 mt-1 font-mono">/{form.slug}</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-none shadow-sm border border-gray-100 p-6 space-y-5">
        {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Page Title</label>
            <input value={form.title ?? ''} onChange={(e) => set('title', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Slug</label>
            <input value={form.slug ?? ''} onChange={(e) => set('slug', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Content (HTML supported)</label>
          <textarea value={form.content ?? ''} onChange={(e) => set('content', e.target.value)} rows={18}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" />
        </div>
        <div className="flex items-center gap-3">
          <input type="checkbox" id="pub" checked={form.isPublished ?? false} onChange={(e) => set('isPublished', e.target.checked)} className="accent-red-600" />
          <label htmlFor="pub" className="text-sm text-gray-700 font-medium">Published</label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
          <button type="button" onClick={() => router.back()} className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2.5">Cancel</button>
        </div>
      </form>
    </div>
  );
}
