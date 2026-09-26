import Image from 'next/image';
import Link from 'next/link';
import { photos, type PhotoKey } from '@/lib/photos';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

const DESTINATIONS: Array<{ name: string; fact: string; detail: string; href: string; photo: PhotoKey; className: string }> = [
  {
    name: 'Everest Region',
    fact: '8,849 m',
    detail: 'Sherpa villages, Tengboche monastery and the trail to base camp.',
    href: '/catalog?q=Everest',
    photo: 'everestView',
    className: 'lg:col-span-7 lg:row-span-2 min-h-[440px]',
  },
  {
    name: 'Annapurna',
    fact: '8,091 m',
    detail: 'The Circuit, the Sanctuary and sunrise from Poon Hill.',
    href: '/catalog?q=Annapurna',
    photo: 'annapurnaGolden',
    className: 'lg:col-span-5 min-h-[260px]',
  },
  {
    name: 'Pokhara',
    fact: 'Lakeside',
    detail: 'Paragliding, Phewa Lake and the gateway to the Annapurnas.',
    href: '/catalog?location=Pokhara',
    photo: 'pokharaParagliders',
    className: 'lg:col-span-5 min-h-[260px]',
  },
  {
    name: 'Chitwan',
    fact: 'UNESCO',
    detail: 'One-horned rhinos, jeep safaris and dugout canoes.',
    href: '/catalog?location=Chitwan',
    photo: 'chitwanRhino',
    className: 'lg:col-span-4 min-h-[300px]',
  },
  {
    name: 'Kathmandu Valley',
    fact: '7 heritage zones',
    detail: 'Durbar squares, stupas and living Newari culture.',
    href: '/catalog?location=Kathmandu',
    photo: 'bhaktapurNight',
    className: 'lg:col-span-4 min-h-[300px]',
  },
  {
    name: 'Upper Mustang',
    fact: 'Kingdom of Lo',
    detail: 'Walled Lo Manthang, sky caves and the high desert.',
    href: '/catalog?q=Mustang',
    photo: 'mustangChorten',
    className: 'lg:col-span-4 min-h-[300px]',
  },
];

export default function Destinations() {
  return (
    <section className="bg-sand-100 py-20 lg:py-28">
      <div className="container-x">
        <SectionHeading
          eyebrow="Where to go"
          title={<>Where will Nepal <span className="serif-accent text-brand-500">take</span> you?</>}
          description="From the roof of the world to rhino country — start with the places travellers fall for first."
        />

        <div className="mt-12 grid gap-3 lg:grid-cols-12 lg:gap-4">
          {DESTINATIONS.map((d, i) => {
            const photo = photos[d.photo];
            return (
              <Reveal key={d.name} className={`flex ${d.className}`} delay={(i % 3) * 100}>
              <Link
                href={d.href}
                className="zoom-parent group relative isolate flex flex-1 flex-col justify-end overflow-hidden p-6 text-white sm:p-8"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  placeholder="blur"
                  sizes={i === 0 ? '(min-width: 1024px) 58vw, 100vw' : '(min-width: 1024px) 42vw, 100vw'}
                  className="zoom-img -z-10 object-cover"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-950/85 via-navy-950/20 to-transparent" />
                <span className="absolute right-5 top-5 border border-white/40 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] backdrop-blur-sm">
                  {d.fact}
                </span>
                <h3 className={`font-extrabold leading-none tracking-tight ${i === 0 ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'}`}>{d.name}</h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">{d.detail}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-brand-400 opacity-90 transition-all duration-500 group-hover:gap-3">
                  Discover trips <span aria-hidden="true">→</span>
                </span>
              </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
