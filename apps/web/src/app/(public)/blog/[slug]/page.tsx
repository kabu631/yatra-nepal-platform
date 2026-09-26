import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ApiError, blogApi, type BlogPost } from '@/lib/api';
import { STATIC_POSTS, getStaticPost } from '@/lib/static-blog-posts';
import { journalEntries, formatJournalDate, type JournalEntry } from '@/lib/journal';
import { blogPhoto } from '@/lib/imagery';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';
import { absoluteUrl, site } from '@/lib/site';
import { metaDescription, pageMetadata } from '@/lib/seo';
import JsonLd from '@/components/json-ld';
import Breadcrumbs from '@/components/ui/breadcrumbs';
import SmartImage from '@/components/ui/smart-image';
import JournalCard from '@/components/journal-card';

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return STATIC_POSTS.map((p) => ({ slug: p.slug }));
}

interface Props {
  params: Promise<{ slug: string }>;
}

interface Article {
  entry: JournalEntry;
  html: string;
  updated: string;
}

/** Admin-written posts win over the built-in article with the same slug. */
const getArticle = cache(async (slug: string): Promise<Article | null> => {
  let post: BlogPost | null = null;
  try {
    post = await blogApi.getBySlug(slug);
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 404)) console.error(`Blog lookup failed for ${slug}`, err);
  }

  if (post) {
    const photo = blogPhoto(post.slug, post.category);
    const words = post.content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    return {
      entry: {
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt ?? metaDescription(post.content.replace(/<[^>]+>/g, ' ')),
        category: post.category ?? 'Travel',
        author: post.author?.fullName ?? site.name,
        date: post.publishedAt ?? post.createdAt,
        readMinutes: Math.max(1, Math.round(words / 220)),
        image: post.featuredImage ? { src: post.featuredImage, alt: post.title, fallback: photo.src } : { src: photo.src, alt: photo.alt, fallback: photo.src },
        tags: post.tags ?? [],
      },
      html: sanitizeRichText(post.content),
      updated: post.publishedAt ?? post.createdAt,
    };
  }

  const builtIn = getStaticPost(slug);
  if (!builtIn) return null;
  const all = await journalEntries();
  const entry = all.find((e) => e.slug === slug);
  return entry ? { entry, html: builtIn.content, updated: entry.date } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return { title: 'Article not found', robots: { index: false } };
  const { entry } = article;
  const src = entry.image.src;
  const url = typeof src === 'string' ? (src.startsWith('http') ? src : absoluteUrl(src)) : absoluteUrl(src.src);
  return pageMetadata({
    title: entry.title,
    description: metaDescription(entry.excerpt),
    path: `/blog/${slug}`,
    type: 'article',
    image: typeof src === 'string' ? { url } : { url, width: src.width, height: src.height },
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  const { entry, html } = article;

  const related = (await journalEntries()).filter((e) => e.slug !== slug).sort((a, b) => Number(b.category === entry.category) - Number(a.category === entry.category)).slice(0, 3);
  const imageSrc = entry.image.src;
  const imageUrl = typeof imageSrc === 'string' ? (imageSrc.startsWith('http') ? imageSrc : absoluteUrl(imageSrc)) : absoluteUrl(imageSrc.src);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: entry.title,
    description: metaDescription(entry.excerpt),
    image: [imageUrl],
    datePublished: entry.date,
    dateModified: article.updated,
    author: { '@type': 'Person', name: entry.author },
    publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: absoluteUrl('/icons/icon-512.png') } },
    mainEntityOfPage: absoluteUrl(`/blog/${slug}`),
    articleSection: entry.category,
    ...(entry.tags.length ? { keywords: entry.tags.join(', ') } : {}),
  };

  return (
    <article>
      <JsonLd data={jsonLd} />
      <header className="relative isolate overflow-hidden bg-navy-950 text-white">
        <SmartImage src={entry.image.src} fallback={entry.image.fallback} alt={entry.image.alt} fill priority sizes="100vw" quality={80} className="-z-10 object-cover opacity-80" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950 via-navy-950/55 to-navy-950/40" aria-hidden="true" />
        <div className="container-x pb-14 pt-[calc(var(--header-h)+3rem)] lg:pb-20 lg:pt-[calc(var(--header-h)+6rem)]">
          <Breadcrumbs items={[{ name: 'Journal', href: '/blog' }, { name: entry.title, href: `/blog/${slug}` }]} />
          <p className="eyebrow mt-8 !text-brand-400">{entry.category}</p>
          <h1 className="hero-text-shadow mt-4 max-w-4xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{entry.title}</h1>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-white/65">
            By {entry.author} · <time dateTime={entry.date}>{formatJournalDate(entry.date)}</time> · {entry.readMinutes} min read
          </p>
        </div>
      </header>

      <div className="container-x py-12 lg:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="text-xl font-medium leading-relaxed text-navy-800/80">{entry.excerpt}</p>
          <div className="cms-content mt-10" dangerouslySetInnerHTML={{ __html: html }} />

          {entry.tags.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-2">
              {entry.tags.map((t) => (
                <li key={t} className="border border-sand-300 px-3 py-1 text-xs font-bold text-navy-800/70">#{t}</li>
              ))}
            </ul>
          )}

          <aside className="mt-14 flex flex-col gap-5 bg-navy-800 p-8 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow !text-brand-400">Inspired?</p>
              <p className="mt-2 text-xl font-extrabold">Turn this story into your trip.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/catalog" className="btn btn-primary">Browse trips</Link>
              <Link href="/contact?subject=Custom%20Trek" className="btn btn-ghost-light">Ask an expert</Link>
            </div>
          </aside>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-sand-200 bg-sand-100 py-16 lg:py-20" aria-labelledby="related-heading">
          <div className="container-x">
            <h2 id="related-heading" className="text-3xl font-extrabold text-navy-800">
              Keep <span className="serif-accent text-brand-500">reading</span>
            </h2>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((e) => (
                <JournalCard key={e.slug} entry={e} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
