import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { photos } from '@/lib/photos';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

const SERVICES: Array<{ title: string; body: string; href: string; cta: string; photo: { src: StaticImageData; alt: string }; chips: string[] }> = [
  {
    title: 'Hotels & lodges',
    body: 'Lakeside resorts, heritage hotels and warm mountain teahouses.',
    href: '/hotels',
    cta: 'Find a stay',
    photo: photos.mountainTeahouse,
    chips: ['Pokhara', 'Kathmandu', 'Chitwan', 'Nagarkot'],
  },
  {
    title: 'Flights',
    body: 'Scenic domestic hops and international connections.',
    href: '/flights',
    cta: 'Search flights',
    photo: photos.planeWingDawn,
    chips: ['KTM → PKR', 'KTM → LUA', 'PKR → JMO'],
  },
  {
    title: 'Tourist buses',
    body: 'Comfortable coaches with seat selection on the main routes.',
    href: '/buses',
    cta: 'Find a bus',
    photo: photos.mountainRoad,
    chips: ['Kathmandu – Pokhara', 'Pokhara – Chitwan'],
  },
];

export default function ServicesStrip() {
  return (
    <section className="container-x py-20 lg:py-28">
      <SectionHeading
        eyebrow="Stays & transport"
        title={<>Everything between the <span className="serif-accent text-brand-500">highlights</span></>}
        description="Get there, sleep well, keep going — booked alongside your trip in the same checkout."
      />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {SERVICES.map((s, i) => (
          <Reveal key={s.href} className="flex" delay={i * 100}>
          <Link
            href={s.href}
            className="zoom-parent group flex flex-1 flex-col bg-white shadow-card transition-shadow duration-500 hover:shadow-lift"
          >
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image src={s.photo.src} alt={s.photo.alt} fill placeholder="blur" sizes="(min-width: 768px) 33vw, 100vw" className="zoom-img object-cover" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-2xl font-extrabold text-navy-800">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-800/60">{s.body}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {s.chips.map((chip) => (
                  <span key={chip} className="border border-sand-200 bg-sand-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800/70">
                    {chip}
                  </span>
                ))}
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-navy-800 group-hover:text-brand-600">
                {s.cta}
                <svg className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M4 10h12m-5-5l5 5-5 5" />
                </svg>
              </span>
            </div>
          </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
