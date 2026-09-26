import Image from 'next/image';
import Link from 'next/link';
import { CATEGORIES, EXPERIENCE_CATEGORIES } from '@/lib/categories';
import { CATEGORY_TILE } from '@/lib/imagery';
import { photos } from '@/lib/photos';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

// Bento layout: the first tile is tall, the rest fill around it.
const LAYOUT = [
  'lg:col-span-2 lg:row-span-2 min-h-[420px] lg:min-h-0',
  'lg:col-span-2 min-h-[260px]',
  'min-h-[260px]',
  'min-h-[260px]',
  'lg:col-span-2 min-h-[260px]',
  'lg:col-span-2 min-h-[260px]',
];

export default function ExperienceTiles() {
  return (
    <section className="container-x py-20 lg:py-28">
      <SectionHeading
        eyebrow="Choose your adventure"
        title={<>Every way to <span className="serif-accent text-brand-500">experience</span> Nepal</>}
        description="From teahouse treks to 8,000-metre expeditions, jungle safaris to living temples — curated with local operators who know every trail."
        action={{ href: '/catalog', label: 'All experiences' }}
      />

      <div className="mt-12 grid auto-rows-[minmax(260px,auto)] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
        {EXPERIENCE_CATEGORIES.map((key, i) => {
          const photo = photos[CATEGORY_TILE[key]];
          const info = CATEGORIES[key];
          return (
            <Reveal key={key} className={`flex ${LAYOUT[i]}`} delay={(i % 3) * 90}>
            <Link
              href={`/catalog?category=${key}`}
              className="zoom-parent group relative isolate flex flex-1 flex-col justify-end overflow-hidden p-6 text-white sm:p-7"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                placeholder="blur"
                sizes={i === 0 ? '(min-width: 1024px) 33vw, 100vw' : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
                className="zoom-img -z-10 object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/90 via-navy-950/25 to-transparent transition-opacity duration-500 group-hover:opacity-90" />
              <span className="absolute left-6 top-6 font-display text-lg italic text-white/80 sm:left-7 sm:top-7">0{i + 1}</span>
              <h3 className={`font-extrabold leading-tight ${i === 0 ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{info.plural}</h3>
              <p className={`mt-2 max-w-sm text-sm leading-relaxed text-white/75 ${i === 0 ? '' : 'line-clamp-2'}`}>{info.blurb}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-400">
                Explore
                <svg className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M4 10h12m-5-5l5 5-5 5" />
                </svg>
              </span>
            </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
