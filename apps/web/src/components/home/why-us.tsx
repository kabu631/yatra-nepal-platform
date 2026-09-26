import Image from 'next/image';
import Link from 'next/link';
import { photos } from '@/lib/photos';
import Reveal from '../ui/reveal';

const PROMISES = [
  {
    title: 'Verified local operators',
    body: 'Every guide, agency and lodge is licence-checked and vetted before it can list a single trip.',
    icon: 'M12 3l7 3v5c0 4.5-3 8.3-7 9.5-4-1.2-7-5-7-9.5V6l7-3zm-3 9l2 2 4-4',
  },
  {
    title: 'Fair dual pricing',
    body: 'See the price you will actually pay — in NPR for Nepali nationals, USD for visitors, permits included.',
    icon: 'M12 3v18M16.5 7.5c-.8-1.2-2.4-2-4.5-2-2.8 0-4.5 1.4-4.5 3.2 0 4.3 9 2.2 9 6.6 0 1.8-1.8 3.2-4.5 3.2-2.3 0-4-.9-4.8-2.3',
  },
  {
    title: 'One checkout for everything',
    body: 'Flights, stays and activities that go together are booked together — one basket, one payment.',
    icon: 'M4 7h16l-1.5 10.5a2 2 0 01-2 1.5H7.5a2 2 0 01-2-1.5L4 7zm4 0V5.5a4 4 0 018 0V7',
  },
  {
    title: 'Pay your way, safely',
    body: 'eSewa, Khalti, ConnectIPS or international cards — every payment is verified with the gateway.',
    icon: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7zm0 3h18M7 15h3',
  },
];

export default function WhyUs() {
  return (
    <section className="container-x grid gap-14 py-20 lg:grid-cols-2 lg:items-center lg:gap-20 lg:py-28">
      {/* Photo collage */}
      <Reveal variant="zoom" className="relative pb-16 pr-10 sm:pb-20 sm:pr-20">
        <div className="relative aspect-[4/5] overflow-hidden">
          <Image src={photos.khumbuPorters.src} alt={photos.khumbuPorters.alt} fill placeholder="blur" sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
        </div>
        <div className="absolute bottom-0 right-0 w-[55%] border-[10px] border-sand-50 shadow-lift">
          <div className="relative aspect-square">
            <Image src={photos.prayerWheels.src} alt={photos.prayerWheels.alt} fill placeholder="blur" sizes="(min-width: 1024px) 22vw, 50vw" className="object-cover" />
          </div>
        </div>
        <div className="absolute left-6 top-6 bg-brand-500 px-5 py-4 text-white shadow-glow sm:left-8 sm:top-8">
          <p className="font-display text-3xl italic leading-none">Namaste</p>
          <p className="mt-1 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/85">Local in every sense</p>
        </div>
      </Reveal>

      <div>
        <Reveal>
          <p className="eyebrow">Why travel with us</p>
          <h2 className="mt-4 text-3xl font-extrabold leading-[1.08] text-navy-800 sm:text-4xl lg:text-5xl">
            Born in Kathmandu, built for <span className="serif-accent text-brand-500">every</span> traveller
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-800/60">
            We connect you straight to the people who know these mountains best — and handle the logistics so the
            only thing you have to do is look up.
          </p>
        </Reveal>

        <ul className="mt-10 grid gap-8 sm:grid-cols-2">
          {PROMISES.map((p, i) => (
            <Reveal as="li" key={p.title} delay={i * 90}>
              <span className="flex h-12 w-12 items-center justify-center bg-navy-800 text-brand-400">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={p.icon} />
                </svg>
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-navy-800">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-800/60">{p.body}</p>
            </Reveal>
          ))}
        </ul>

        <Link href="/about" className="btn btn-outline mt-10">
          Our story
          <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M4 10h12m-5-5l5 5-5 5" />
          </svg>
        </Link>
      </div>
    </section>
  );
}
