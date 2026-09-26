import type { Metadata } from 'next';
import Link from 'next/link';
import { journalEntries, formatJournalDate } from '@/lib/journal';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import SmartImage from '@/components/ui/smart-image';
import JournalBrowser from '@/components/journal-browser';

export const revalidate = 1800;

export const metadata: Metadata = pageMetadata({
  title: 'Travel journal — Nepal guides, festivals & stories',
  description: 'Guides, festival calendars and field notes from local writers: trekking seasons, national parks, Newari culture and where to eat in Pokhara.',
  path: '/blog',
});

export default async function BlogPage() {
  const entries = await journalEntries();
  const [featured, ...rest] = entries;

  return (
    <>
      <PageHero
        eyebrow="The journal"
        title={<>Stories from the <span className="serif-accent text-brand-400">trail</span></>}
        description="Guides, festivals and field notes from the people who live and work in these mountains."
        image={photos.rhododendronMachapuchare}
        breadcrumbs={[{ name: 'Journal', href: '/blog' }]}
      />

      {featured && (
        <section className="container-x py-12 lg:py-16" aria-label="Featured story">
          <article className="zoom-parent group relative grid overflow-hidden bg-white shadow-card lg:grid-cols-[1.3fr_1fr]">
            <div className="relative aspect-[16/10] overflow-hidden bg-navy-800 lg:aspect-auto lg:min-h-[26rem]">
              <SmartImage src={featured.image.src} fallback={featured.image.fallback} alt={featured.image.alt} fill priority sizes="(min-width: 1024px) 56vw, 100vw" className="zoom-img object-cover" />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10">
              <p className="eyebrow">Featured · {featured.category}</p>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight text-navy-800 sm:text-4xl">
                <Link href={`/blog/${featured.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand-600">
                  {featured.title}
                </Link>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-navy-800/65">{featured.excerpt}</p>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-navy-800/45">
                {featured.author} · <time dateTime={featured.date}>{formatJournalDate(featured.date)}</time> · {featured.readMinutes} min read
              </p>
            </div>
          </article>
        </section>
      )}

      {rest.length > 0 && (
        <section className="container-x pb-20 lg:pb-28" aria-label="All stories">
          <JournalBrowser entries={rest} />
        </section>
      )}
    </>
  );
}
