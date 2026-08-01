'use client';

import { useState } from 'react';
import Link from 'next/link';
import { STATIC_POSTS } from '@/lib/static-blog-posts';

const CATEGORIES = [
  'All',
  'Cultural',
  'City Travel',
  'Wildlife and National Parks',
  'Natural Resources',
  'Festivals',
  'Lifestyle',
  'Village Tour',
];

export default function BlogPage() {
  const [search, setSearch]               = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  const filteredPosts = STATIC_POSTS.filter((post) => {
    const matchesCategory = activeCategory === 'All' || post.category === activeCategory;
    const matchesSearch   =
      post.title.toLowerCase().includes(search.toLowerCase()) ||
      post.summary.toLowerCase().includes(search.toLowerCase()) ||
      post.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF5B00]">Yatra Journal</span>
        <h1 className="text-4xl font-extrabold text-gray-900 mt-2 mb-4">Adventure & Travel Blog</h1>
        <p className="text-gray-600 text-sm">
          Guides, safety tips, stories, and recommendations from local experts to help you prepare for the trip of a lifetime.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => { setActiveCategory(cat); setSearch(''); }}
            className={`px-4 py-2 rounded-none text-xs font-semibold transition-all ${
              activeCategory === cat
                ? 'bg-[#FF5B00] text-white shadow-md'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="max-w-md mx-auto mb-12">
        <div className="relative">
          <input
            type="text"
            placeholder={`Search in ${activeCategory === 'All' ? 'all categories' : activeCategory}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-none text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5B00] bg-white text-gray-800"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-3.5 text-xs text-gray-400 hover:text-gray-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Blog Grid */}
      <div className="grid md:grid-cols-2 gap-8">
        {filteredPosts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group flex flex-col md:flex-row bg-white border border-gray-100 rounded-none overflow-hidden shadow-sm hover:shadow-lg transition-all duration-200 h-full min-h-[220px]"
          >
            {/* Emoji Card Banner */}
            <div className={`w-full md:w-44 bg-gradient-to-br ${post.color} flex items-center justify-center text-5xl p-6 relative group-hover:scale-[1.02] transition-transform duration-300 flex-shrink-0`}>
              <span className="select-none">{post.emoji}</span>
            </div>

            {/* Content Details */}
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2.5 text-xs text-gray-500 font-medium">
                  <span className="bg-[#FFF4EE] text-red-700 px-2 py-0.5 rounded font-bold uppercase text-[10px]">
                    {post.category}
                  </span>
                  <span>•</span>
                  <span>{post.readTime}</span>
                </div>
                <h3 className="font-bold text-gray-950 text-base mb-1.5 group-hover:text-[#FF5B00] transition-colors">
                  {post.title}
                </h3>
                <p className="text-gray-600 text-xs line-clamp-3 leading-relaxed mb-4">
                  {post.summary}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-[11px] text-gray-400">
                <span>By {post.author}</span>
                <span className="flex items-center gap-1 text-[#FF5B00] font-semibold text-xs">
                  Read article →
                </span>
              </div>
            </div>
          </Link>
        ))}

        {filteredPosts.length === 0 && (
          <div className="col-span-2 text-center py-16 text-gray-500 text-sm">
            No articles found matching &quot;{search}&quot; in {activeCategory}.
          </div>
        )}
      </div>
    </div>
  );
}
