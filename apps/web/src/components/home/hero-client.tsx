'use client';

import Image, { type StaticImageData } from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import SearchWidget, { type SearchTab } from './search-widget';

export interface HeroSlide {
  src: string | StaticImageData;
  alt: string;
  caption: string;
}

interface Props {
  slides: HeroSlide[];                          // Tours tab slideshow; slide 0 is the LCP image
  tabImages: Record<Exclude<SearchTab, 'tours'>, HeroSlide>;
}

const COPY: Record<SearchTab, { eyebrow: string; title: [string, string, string]; body: string }> = {
  tours: {
    eyebrow: 'Treks · Expeditions · Culture',
    title: ['Explore Nepal’s ', 'majestic', ' wonders'],
    body: 'Handcrafted Himalayan treks, mountain expeditions and cultural journeys — run by verified local experts.',
  },
  flights: {
    eyebrow: 'Domestic & international flights',
    title: ['Fly ', 'above', ' the Himalaya'],
    body: 'Mountain hops to Lukla, Pokhara and Jomsom, plus international connections — booked in minutes.',
  },
  hotels: {
    eyebrow: 'Hotels, lodges & resorts',
    title: ['Stay somewhere ', 'extraordinary', ''],
    body: 'Heritage hotels, mountain teahouses and lakeside resorts with views worth waking up early for.',
  },
  buses: {
    eyebrow: 'Tourist coaches',
    title: ['See Nepal ', 'by road', ''],
    body: 'Comfortable tourist buses linking Kathmandu, Pokhara, Chitwan and Lumbini, with seats you choose.',
  },
};

const SLIDE_MS = 7000;

export default function HeroClient({ slides, tabImages }: Props) {
  const [tab, setTab] = useState<SearchTab>('tours');
  const [index, setIndex] = useState(0);
  const [mounted, setMounted] = useState(false); // defer extra slides until after first paint
  const [paused, setPaused] = useState(false);

  // Deep links such as /?service=flights open the matching tab.
  useEffect(() => {
    const service = new URLSearchParams(window.location.search).get('service');
    if (service === 'flights' || service === 'hotels' || service === 'buses') setTab(service);
  }, []);

  useEffect(() => {
    const idle = window.setTimeout(() => setMounted(true), 2500);
    return () => window.clearTimeout(idle);
  }, []);

  // Advance the slideshow on the Tours tab; stop in background tabs.
  useEffect(() => {
    if (!mounted || tab !== 'tours' || paused || slides.length < 2) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % slides.length);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [mounted, tab, paused, slides.length]);

  const goTo = useCallback((i: number) => {
    setTab('tours');
    setIndex(i);
  }, []);

  const current = tab === 'tours' ? slides[index] : tabImages[tab];

  return (
    <section
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-navy-950 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Search trips, flights, hotels and buses"
    >
      {/* Backgrounds */}
      <div className="absolute inset-0 -z-10" aria-hidden="true">
        {slides.map((slide, i) => {
          if (i > 0 && !mounted) return null;
          const visible = tab === 'tours' && i === index;
          return (
            <div key={i} className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${visible ? 'opacity-100' : 'opacity-0'}`}>
              <Image
                src={slide.src}
                alt=""
                fill
                priority={i === 0}
                fetchPriority={i === 0 ? 'high' : 'low'}
                sizes="100vw"
                quality={80}
                placeholder={typeof slide.src === 'string' ? 'empty' : 'blur'}
                className={`object-cover ${visible ? 'animate-ken-burns' : ''}`}
              />
            </div>
          );
        })}
        {(Object.keys(tabImages) as Array<keyof typeof tabImages>).map((key) =>
          tab === key || mounted ? (
            <div key={key} className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${tab === key ? 'opacity-100' : 'opacity-0'}`}>
              <Image
                src={tabImages[key].src}
                alt=""
                fill
                sizes="100vw"
                quality={80}
                placeholder={typeof tabImages[key].src === 'string' ? 'empty' : 'blur'}
                className={`object-cover ${tab === key ? 'animate-ken-burns' : ''}`}
              />
            </div>
          ) : null,
        )}
        {/* Scrims keep text legible over any photo */}
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/85 via-navy-950/45 to-navy-950/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/40" />
      </div>

      {/* Content */}
      <div className="container-x relative flex flex-1 flex-col justify-start pb-10 pt-[calc(var(--header-h)+2.5rem)] lg:justify-center lg:pb-14">
        {/* All four headlines share one grid cell (only the active one shows), so the
            block keeps the height of the longest and the search form below never moves. */}
        <div className="grid max-w-3xl">
          {(Object.keys(COPY) as SearchTab[]).map((key) => {
            const c = COPY[key];
            const active = key === tab;
            // Only the visible headline is the page's <h1>.
            const Heading = active ? 'h1' : 'p';
            return (
              <div key={key} aria-hidden={!active} className={`[grid-area:1/1] ${active ? '' : 'invisible'}`}>
                <p className={`eyebrow !text-brand-400 ${active ? 'animate-fade-up' : ''}`}>{c.eyebrow}</p>
                <Heading
                  className={`hero-text-shadow mt-5 text-[2.6rem] font-extrabold leading-[1.02] tracking-tight [animation-delay:80ms] sm:text-6xl lg:text-7xl xl:text-[5.25rem] ${active ? 'animate-fade-up' : ''}`}
                >
                  {c.title[0]}
                  <span className="serif-accent text-brand-400">{c.title[1]}</span>
                  {c.title[2]}
                </Heading>
                <p className={`mt-6 max-w-xl text-base leading-relaxed text-white/80 [animation-delay:160ms] sm:text-lg ${active ? 'animate-fade-up' : ''}`}>
                  {c.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 w-full max-w-5xl animate-fade-up [animation-delay:240ms] lg:mt-12">
          <SearchWidget tab={tab} onTabChange={setTab} />
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-xs font-semibold text-white/75">
          {['Verified local operators', 'Pay with eSewa, Khalti or card', 'Instant booking confirmation'].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <svg className="h-4 w-4 text-brand-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
                <path d="M4.5 10.5l3.5 3.5 7.5-8" />
              </svg>
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Caption + slide controls */}
      <div className="container-x relative flex min-h-12 items-end justify-between gap-6 pb-6">
        <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">
          <span className="h-px w-8 bg-white/40" aria-hidden="true" />
          <span className="truncate">{current?.caption}</span>
        </p>
        {tab === 'tours' && slides.length > 1 && (
          <div className="flex items-center gap-2" role="group" aria-label="Choose photo">
            {slides.map((slide, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show photo ${i + 1}: ${slide.caption}`}
                aria-current={i === index}
                className="group relative h-6 w-8 sm:w-10"
              >
                <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-white/25" />
                <span
                  className={`absolute left-0 top-1/2 h-0.5 -translate-y-1/2 bg-brand-500 transition-[width] ${
                    i === index && mounted ? 'w-full duration-[7000ms] ease-linear' : 'w-0 duration-300'
                  } ${paused && i === index ? '!w-full !duration-300' : ''}`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
