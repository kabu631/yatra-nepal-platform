import type { Metadata } from 'next';
import { catalogApi, type PaginationMeta, type ProductCard } from '@/lib/api';
import { journalEntries } from '@/lib/journal';
import Hero from '@/components/home/hero';
import StatsBand from '@/components/home/stats-band';
import ExperienceTiles from '@/components/home/experience-tiles';
import FeaturedTrips from '@/components/home/featured-trips';
import TripCombos from '@/components/home/trip-combos';
import Destinations from '@/components/home/destinations';
import WhyUs from '@/components/home/why-us';
import ServicesStrip from '@/components/home/services-strip';
import JournalTeaser from '@/components/home/journal-teaser';
import CtaBand from '@/components/home/cta-band';

// Static, refreshed every 5 minutes — or immediately when the API revalidates "catalog".
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const EMPTY: { data: ProductCard[]; meta: PaginationMeta } = { data: [], meta: { total: 0, page: 1, limit: 12, totalPages: 0 } };

export default async function Home() {
  const [list, bundles, journal] = await Promise.all([
    catalogApi.list({ limit: 12 }).catch(() => EMPTY),
    catalogApi.popularBundles().catch(() => []),
    journalEntries(),
  ]);

  // Prefer trips with a bookable upcoming departure, then newest first (API order).
  const featured = [...list.data]
    .filter((p) => !['FLIGHT', 'BUS', 'HOTEL'].includes(p.category))
    .sort((a, b) => Number(b.departures.length > 0) - Number(a.departures.length > 0))
    .slice(0, 4);

  return (
    <>
      <Hero />
      <StatsBand />
      <ExperienceTiles />
      <FeaturedTrips products={featured} />
      <TripCombos bundles={bundles} />
      <Destinations />
      <WhyUs />
      <div className="bg-white">
        <ServicesStrip />
      </div>
      <JournalTeaser entries={journal} />
      <CtaBand />
    </>
  );
}
