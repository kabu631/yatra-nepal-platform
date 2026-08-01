import Link from 'next/link';
import { STATIC_POSTS } from '@/lib/static-blog-posts';

const CATEGORIES = [
  { label: 'Cultural',                    emoji: '🕌' },
  { label: 'City Travel',                 emoji: '🏙️' },
  { label: 'Wildlife and National Parks', emoji: '🦏' },
  { label: 'Natural Resources',           emoji: '🌊' },
  { label: 'Festivals',                   emoji: '🪔' },
  { label: 'Lifestyle',                   emoji: '⛺' },
  { label: 'Village Tour',                emoji: '🏡' },
];

interface Props {
  currentSlug?: string;
}

export default function BlogSidebar({ currentSlug }: Props) {
  const otherPosts = STATIC_POSTS.filter((p) => p.slug !== currentSlug).slice(0, 4);

  return (
    <aside className="w-full lg:w-72 shrink-0 space-y-6">

      {/* Other articles */}
      {otherPosts.length > 0 && (
        <div className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-4 pt-4 pb-3">
            More Articles
          </p>
          <div className="divide-y divide-gray-50">
            {otherPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors group"
              >
                <span className={`flex-shrink-0 w-10 h-10 rounded-none bg-gradient-to-br ${post.color} flex items-center justify-center text-lg`}>
                  {post.emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-800 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug">
                    {post.title}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{post.readTime}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="px-4 py-3 border-t border-gray-50">
            <Link href="/blog" className="text-xs font-semibold text-red-600 hover:underline">
              View all articles →
            </Link>
          </div>
        </div>
      )}

      {/* Categories */}
      <div className="bg-white rounded-none border border-gray-100 shadow-sm overflow-hidden">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-4 pt-4 pb-3">
          Browse by Category
        </p>
        <nav className="pb-3">
          {CATEGORIES.map(({ label, emoji }) => (
            <Link
              key={label}
              href={`/blog?category=${encodeURIComponent(label)}`}
              className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
            >
              <span>{emoji}</span>
              <span className="font-medium">{label}</span>
            </Link>
          ))}
        </nav>
      </div>

      {/* Newsletter / CTA */}
      <div className="bg-red-600 text-white rounded-none p-5">
        <p className="text-sm font-bold mb-1">Plan your Nepal trip</p>
        <p className="text-xs opacity-80 mb-4 leading-relaxed">
          Browse hundreds of verified tours, treks, and adventures — from Everest to Chitwan.
        </p>
        <Link
          href="/catalog"
          className="block text-center bg-white text-red-600 font-bold text-sm px-4 py-2.5 rounded-none hover:bg-red-50 transition-colors"
        >
          Explore Tours →
        </Link>
      </div>

      {/* Back to blog */}
      <Link
        href="/blog"
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors font-medium"
      >
        ← Back to Blog
      </Link>

    </aside>
  );
}
