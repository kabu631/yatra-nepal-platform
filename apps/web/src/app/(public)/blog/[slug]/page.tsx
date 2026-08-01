import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { blogApi } from '@/lib/api';
import { getStaticPost } from '@/lib/static-blog-posts';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';
import BlogSidebar from '@/components/blog-sidebar';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const staticPost = getStaticPost(slug);
  if (staticPost) {
    return { title: staticPost.title, description: staticPost.summary };
  }
  try {
    const post = await blogApi.getBySlug(slug);
    return { title: post.title, description: post.excerpt ?? undefined };
  } catch { return {}; }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;

  let apiPost: Awaited<ReturnType<typeof blogApi.getBySlug>> | null = null;
  try { apiPost = await blogApi.getBySlug(slug); } catch { /* fall through to static */ }

  const staticPost = getStaticPost(slug);

  if (!apiPost && !staticPost) notFound();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col lg:flex-row gap-10">

        {/* ── Sidebar ── */}
        <BlogSidebar currentSlug={slug} />

        {/* ── Article ── */}
        <article className="flex-1 min-w-0">
          {apiPost ? (
            <>
              {apiPost.category && (
                <span className="inline-block text-xs font-bold text-[#FF5B00] uppercase tracking-wider mb-3">
                  {apiPost.category}
                </span>
              )}
              <h1 className="text-4xl font-extrabold text-gray-900 mb-4 leading-tight">{apiPost.title}</h1>

              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-8 pb-8 border-b border-gray-100">
                <span className="font-medium text-gray-700">{apiPost.author.fullName}</span>
                <span>·</span>
                <span>
                  {apiPost.publishedAt
                    ? new Date(apiPost.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                    : new Date(apiPost.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
                {apiPost.tags.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap">
                    {apiPost.tags.map((t) => (
                      <span key={t} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-none">{t}</span>
                    ))}
                  </div>
                )}
              </div>

              {apiPost.featuredImage && (
                <img src={apiPost.featuredImage} alt={apiPost.title} className="w-full rounded-none mb-8 shadow-sm" />
              )}

              <div
                className="cms-content"
                dangerouslySetInnerHTML={{ __html: sanitizeRichText(apiPost.content) }}
              />
            </>
          ) : (
            <>
              <span className="inline-block text-xs font-bold text-[#FF5B00] uppercase tracking-wider mb-3">
                {staticPost!.category}
              </span>
              <h1 className="text-4xl font-extrabold text-gray-900 mb-4 leading-tight">
                {staticPost!.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-8 pb-8 border-b border-gray-100">
                <span className="font-medium text-gray-700">{staticPost!.author}</span>
                <span>·</span>
                <span>{staticPost!.date}</span>
                <span>·</span>
                <span>{staticPost!.readTime}</span>
              </div>

              {/* Hero emoji banner */}
              <div className={`w-full h-48 bg-gradient-to-br ${staticPost!.color} rounded-none flex items-center justify-center text-7xl mb-10 shadow-sm`}>
                {staticPost!.emoji}
              </div>

              <div
                className="cms-content"
                dangerouslySetInnerHTML={{ __html: staticPost!.content }}
              />

              <div className="mt-12 pt-8 border-t border-gray-100">
                <Link href="/blog" className="text-sm text-[#FF5B00] hover:underline font-medium">
                  ← Back to all articles
                </Link>
              </div>
            </>
          )}
        </article>

      </div>
    </div>
  );
}
