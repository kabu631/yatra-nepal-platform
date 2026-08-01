'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { blogAdminApi } from '@/lib/api';

const BLOG_CATEGORIES = ['Travel Guide', 'Trekking Tips', 'Destination', 'Culture', 'Food', 'Adventure', 'News'];

export default function NewBlogPost() {
  const { token } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    title: '', slug: '', excerpt: '', content: '',
    featuredImage: '', category: '', tags: '', isPublished: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  function autoSlug(title: string) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const tags = form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
      await blogAdminApi.create({ ...form, tags }, token);
      router.push('/admin/blog');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New Blog Post</h1>
        <p className="text-sm text-gray-500 mt-1">Write a travel guide, destination story, or update</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-none shadow-sm border border-gray-100 p-6 space-y-5">
        {error && <p className="text-sm text-red-600 bg-red-50 px-4 py-2 rounded-lg">{error}</p>}

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Title *</label>
          <input required value={form.title}
            onChange={(e) => { set('title', e.target.value); if (!form.slug) set('slug', autoSlug(e.target.value)); }}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="10 Best Treks in Nepal for 2025" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Slug *</label>
            <input required value={form.slug} onChange={(e) => set('slug', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
              placeholder="10-best-treks-nepal-2025" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Category</label>
            <select value={form.category} onChange={(e) => set('category', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500">
              <option value="">Select category</option>
              {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Featured Image URL</label>
          <input value={form.featuredImage} onChange={(e) => set('featuredImage', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="https://..." />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Excerpt (short description)</label>
          <textarea value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} rows={2}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="A brief summary shown on the blog listing page&hellip;" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Content (HTML supported) *</label>
          <textarea required value={form.content} onChange={(e) => set('content', e.target.value)} rows={18}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
            placeholder="<h2>Introduction</h2><p>Nepal is home to...</p>" />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tags (comma-separated)</label>
          <input value={form.tags} onChange={(e) => set('tags', e.target.value)}
            className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            placeholder="trekking, everest, nepal, himalaya" />
        </div>

        <div className="flex items-center gap-3">
          <input type="checkbox" id="pub" checked={form.isPublished} onChange={(e) => set('isPublished', e.target.checked)} className="accent-red-600" />
          <label htmlFor="pub" className="text-sm text-gray-700 font-medium">Publish immediately</label>
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors">
            {saving ? 'Saving…' : 'Create Post'}
          </button>
          <button type="button" onClick={() => router.back()} className="text-sm text-gray-500 hover:text-gray-700 px-4 py-2.5">Cancel</button>
        </div>
      </form>
    </div>
  );
}
