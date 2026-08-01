'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cmsAdminApi } from '@/lib/api';

export default function NewCmsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ slug: '', title: '', content: '', isPublished: false });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      await cmsAdminApi.create(form, token);
      router.push('/admin/cms');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New CMS Page</h1>
        <p className="text-sm text-gray-500 mt-1">Create a static content page</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-none shadow-sm border border-gray-100 p-6 space-y-5">
        {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Page Title *</label>
            <input required value={form.title} onChange={(e) => set('title', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="e.g. About Us" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Slug (URL path) *</label>
            <input required value={form.slug} onChange={(e) => set('slug', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" placeholder="e.g. about-us" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Content (HTML supported) *</label>
          <textarea required value={form.content} onChange={(e) => set('content', e.target.value)} rows={16}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono" placeholder="<h2>Welcome</h2><p>Your content here...</p>" />
        </div>
        <div className="flex items-center gap-3">
          <input type="checkbox" id="pub" checked={form.isPublished} onChange={(e) => set('isPublished', e.target.checked)} className="accent-red-600" />
          <label htmlFor="pub" className="text-sm text-gray-700 font-medium">Publish immediately</label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
            {saving ? 'Saving…' : 'Create Page'}
          </button>
          <button type="button" onClick={() => router.back()} className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2.5">Cancel</button>
        </div>
      </form>
    </div>
  );
}
