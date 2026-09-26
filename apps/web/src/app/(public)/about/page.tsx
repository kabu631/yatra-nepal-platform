import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cmsApi } from '@/lib/api';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';
import { site } from '@/lib/site';
import PageHero from '@/components/ui/page-hero';
import Reveal from '@/components/ui/reveal';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'About us',
  description: `${site.name} connects travellers with verified local operators across Nepal — treks, expeditions, cultural tours, flights, hotels and buses, booked in one place.`,
  path: '/about',
});

const VALUES = [
  { title: 'Local first', body: 'Every trip is run by Nepali operators who live where they guide. Your money stays in the mountains.' },
  { title: 'Honest pricing', body: 'Government dual pricing, shown clearly. No hidden booking fees, no surprise permit charges.' },
  { title: 'Safety, always', body: 'Licensed guides, vetted lodges and operators who put acclimatisation ahead of itineraries.' },
  { title: 'Travel lightly', body: 'We favour small groups, community stays and operators who give back to the trails they use.' },
];

export default async function AboutPage() {
  const page = await cmsApi.getBySlug('about');

  return (
    <>
      <PageHero
        size="lg"
        eyebrow="Our story"
        title={<>Nepal, from the <span className="serif-accent text-brand-400">inside</span></>}
        description="A Kathmandu-born marketplace connecting travellers with the guides, lodges and operators who know these mountains best."
        image={photos.boudhanath}
        breadcrumbs={[{ name: 'About', href: '/about' }]}
      />

      <section className="container-x grid gap-12 py-16 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-20 lg:py-24">
        <Reveal variant="zoom" className="relative aspect-[4/5] overflow-hidden">
          <Image src={photos.lumbiniMonks.src} alt={photos.lumbiniMonks.alt} fill placeholder="blur" sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
        </Reveal>
        <Reveal>
          <p className="eyebrow">Who we are</p>
          {page ? (
            <div className="cms-content mt-6" dangerouslySetInnerHTML={{ __html: sanitizeRichText(page.content) }} />
          ) : (
            <div className="cms-content mt-6">
              <p>
                {site.name} was founded by mountain guides, travel planners and engineers who wanted Nepal&apos;s extraordinary
                experiences to be as easy to book as they are to love.
              </p>
              <p>
                We work directly with verified local operators — trekking agencies, expedition outfitters, boutique hotels,
                cultural guides and transport companies — and bring them together in one place, with clear prices and secure payment.
              </p>
            </div>
          )}
        </Reveal>
      </section>

      <section className="bg-navy-950 py-16 text-white lg:py-24">
        <div className="container-x">
          <p className="eyebrow !text-brand-400">What we stand for</p>
          <h2 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl">
            Four promises we <span className="serif-accent text-brand-400">keep</span>
          </h2>
          <div className="mt-12 grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} className="bg-navy-950 p-8" delay={i * 90}>
                <p className="font-display text-2xl italic text-brand-400">0{i + 1}</p>
                <h3 className="mt-4 text-xl font-extrabold">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/65">{v.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x grid grid-cols-2 gap-3 py-16 sm:grid-cols-4 lg:py-24">
        {[photos.khumbuPorters, photos.phewaBoats, photos.bhaktapurNyatapola, photos.himalayanYak].map((p, i) => (
          <Reveal key={p.alt} className={`relative overflow-hidden ${i % 2 ? 'mt-10 aspect-[3/4]' : 'aspect-[3/4]'}`} delay={i * 80}>
            <Image src={p.src} alt={p.alt} fill placeholder="blur" sizes="(min-width: 640px) 25vw, 50vw" className="object-cover" />
          </Reveal>
        ))}
      </section>

      <section className="container-x pb-20 lg:pb-28">
        <div className="flex flex-col items-start justify-between gap-6 bg-brand-500 p-8 text-white sm:p-12 lg:flex-row lg:items-center">
          <div>
            <p className="text-3xl font-extrabold leading-tight sm:text-4xl">Ready when you are.</p>
            <p className="mt-2 text-white/85">Browse trips, or tell us what you&apos;re dreaming of.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/catalog" className="btn bg-white text-navy-800 hover:bg-navy-800 hover:text-white">Browse trips</Link>
            <Link href="/contact" className="btn btn-ghost-light">Talk to us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
