'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { blogAdminApi, type BlogPost } from '@/lib/api';

export default function AdminBlogPage() {
  const { token } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    blogAdminApi.list(token).then(setPosts).finally(() => setLoading(false));
  }, [token]);

  async function handleDelete(id: string, title: string) {
    if (!token || !confirm(`Delete "${title}"?`)) return;
    await blogAdminApi.remove(id, token);
    setPosts((p) => p.filter((x) => x.id !== id));
  }

  async function handleToggle(post: BlogPost) {
    if (!token) return;
    const updated = await blogAdminApi.update(post.id, { isPublished: !post.isPublished }, token);
    setPosts((p) => p.map((x) => (x.id === updated.id ? updated : x)));
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Blog Posts</h1>
          <p className="text-sm text-gray-500 mt-1">Write and publish travel stories, guides, and updates</p>
        </div>
        <Link href="/admin/blog/new" className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
          + New Post
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">Loading&hellip;</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">✍️</p>
          <p>No blog posts yet.</p>
          <Link href="/admin/blog/new" className="text-red-600 text-sm mt-2 inline-block">Write your first post &rarr;</Link>
        </div>
      ) : (
        <div className="bg-white rounded-none shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Title</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Category</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Author</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Date</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-gray-900 max-w-xs">
                    <p className="truncate">{post.title}</p>
                    <p className="text-xs text-gray-400 font-mono">{post.slug}</p>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{post.category ?? '—'}</td>
                  <td className="px-5 py-3.5 text-gray-500">{post.author.fullName}</td>
                  <td className="px-5 py-3.5">
                    <button onClick={() => handleToggle(post)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-none transition-colors ${
                        post.isPublished ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}>
                      {post.isPublished ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400 text-xs">
                    {new Date(post.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3 justify-end">
                      <Link href={`/admin/blog/${post.id}/edit`} className="text-xs text-blue-600 hover:underline font-medium">Edit</Link>
                      <button onClick={() => handleDelete(post.id, post.title)} className="text-xs text-red-500 hover:underline font-medium">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
