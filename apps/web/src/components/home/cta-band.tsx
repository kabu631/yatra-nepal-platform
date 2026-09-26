import Image from 'next/image';
import Link from 'next/link';
import { photos } from '@/lib/photos';
import Reveal from '../ui/reveal';

/** Full-bleed closing call to action. */
export default function CtaBand() {
  const photo = photos.himalayaSunburst;
  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white">
      <Image src={photo.src} alt="" fill placeholder="blur" sizes="100vw" className="-z-10 object-cover opacity-80" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/90 via-navy-950/60 to-navy-950/20" aria-hidden="true" />

      <div className="container-x py-24 lg:py-36">
        <Reveal className="max-w-2xl">
          <p className="eyebrow !text-brand-400">Tailor-made journeys</p>
          <h2 className="mt-5 text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl">
            Your Himalayan story <span className="serif-accent text-brand-400">starts here</span>
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            Tell us your dates, your pace and the view you&apos;re dreaming of. A local expert will shape the trip
            around you — usually within a day.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/contact?subject=Custom%20Trek" className="btn btn-primary">
              Plan a custom trip
              <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="M4 10h12m-5-5l5 5-5 5" />
              </svg>
            </Link>
            <Link href="/catalog" className="btn btn-ghost-light">Browse all trips</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
