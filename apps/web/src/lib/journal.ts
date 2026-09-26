import type { StaticImageData } from 'next/image';
import { blogApi, type BlogPost } from './api';
import { blogPhoto } from './imagery';
import { STATIC_POSTS, type StaticPost } from './static-blog-posts';

/**
 * The travel journal: posts written in the admin (API) plus the built-in
 * articles. Server-only. An admin post with the same slug replaces the built-in one.
 */
export interface JournalEntry {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;          // ISO
  readMinutes: number;
  image: { src: string | StaticImageData; alt: string; fallback: StaticImageData };
  tags: string[];
}

function readingMinutes(html: string): number {
  const words = html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function fromApi(post: BlogPost): JournalEntry {
  const photo = blogPhoto(post.slug, post.category);
  const text = post.excerpt ?? post.content?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180) ?? '';
  return {
    slug: post.slug,
    title: post.title,
    excerpt: text,
    category: post.category ?? 'Travel',
    author: post.author?.fullName ?? 'Yatra Nepal',
    date: post.publishedAt ?? post.createdAt,
    readMinutes: post.content ? readingMinutes(post.content) : 5,
    image: post.featuredImage
      ? { src: post.featuredImage, alt: post.title, fallback: photo.src }
      : { src: photo.src, alt: photo.alt, fallback: photo.src },
    tags: post.tags ?? [],
  };
}

function fromStatic(post: StaticPost): JournalEntry {
  const photo = blogPhoto(post.slug, post.category);
  // "June 22, 2026" would otherwise parse in the server's timezone and can shift a day.
  const parsed = Date.parse(`${post.date} UTC`);
  return {
    slug: post.slug,
    title: post.title,
    excerpt: post.summary,
    category: post.category,
    author: post.author,
    date: Number.isNaN(parsed) ? new Date(0).toISOString() : new Date(parsed).toISOString(),
    readMinutes: parseInt(post.readTime, 10) || readingMinutes(post.content),
    image: { src: photo.src, alt: photo.alt, fallback: photo.src },
    tags: [],
  };
}

export async function journalEntries(): Promise<JournalEntry[]> {
  const apiPosts = await blogApi.list().catch(() => [] as BlogPost[]);
  const fromAdmin = apiPosts.map(fromApi);
  const taken = new Set(fromAdmin.map((p) => p.slug));
  const builtIn = STATIC_POSTS.filter((p) => !taken.has(p.slug)).map(fromStatic);
  return [...fromAdmin, ...builtIn].sort((a, b) => b.date.localeCompare(a.date));
}

export function formatJournalDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
