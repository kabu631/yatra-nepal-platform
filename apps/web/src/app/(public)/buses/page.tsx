import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import { heroImage } from '@/lib/hero-images';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import ServiceSearch from '@/components/transport/service-search';
import RouteResult from '@/components/transport/route-result';

type SP = { from?: string; to?: string; date?: string };
interface Props {
  searchParams: Promise<SP>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  return pageMetadata({
    title: sp.from && sp.to ? `Buses ${sp.from} to ${sp.to}` : 'Tourist bus tickets in Nepal',
    description: 'Book tourist coaches between Kathmandu, Pokhara, Chitwan and Lumbini — choose your seat and pay securely online.',
    path: '/buses',
    noIndex: Boolean(sp.from || sp.to || sp.date),
  });
}

const POPULAR = [
  { from: 'Kathmandu', to: 'Pokhara' },
  { from: 'Kathmandu', to: 'Chitwan' },
  { from: 'Pokhara', to: 'Chitwan' },
  { from: 'Kathmandu', to: 'Lumbini' },
];

export default async function BusesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const query = sp.from && sp.to ? `${sp.from} to ${sp.to}` : sp.to || sp.from || undefined;

  const { data: buses } = await catalogApi
    .list({ category: 'BUS', location: query, limit: 50 })
    .catch(() => ({ data: [] as ProductCard[] }));
  const hero = await heroImage('buses');

  return (
    <>
      <PageHero
        eyebrow="Tourist buses"
        title={<>See Nepal <span className="serif-accent text-brand-400">by road</span></>}
        description="Comfortable tourist coaches on the classic routes — pick your seat when you book."
        image={hero ? { src: hero, alt: 'Tourist bus on a mountain road' } : photos.mountainRoad}
        breadcrumbs={[{ name: 'Buses', href: '/buses' }]}
      >
        <div className="max-w-5xl">
          <ServiceSearch tab="buses" defaults={{ from: sp.from, to: sp.to, date: sp.date }} />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-[0.16em] text-white/50">Popular</span>
          {POPULAR.map((r) => (
            <Link
              key={`${r.from}-${r.to}`}
              href={`/buses?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`}
              className="border border-white/25 px-3 py-1.5 font-bold text-white/85 backdrop-blur-sm transition-colors hover:border-white hover:text-white"
            >
              {r.from} → {r.to}
            </Link>
          ))}
        </div>
      </PageHero>

      <section className="container-x py-12 lg:py-16" aria-labelledby="bus-results">
        <div className="border-b border-sand-200 pb-5">
          <h2 id="bus-results" className="text-2xl font-extrabold text-navy-800">
            {sp.from && sp.to ? `${sp.from} → ${sp.to}` : 'All bus routes'}
          </h2>
          <p className="mt-1 text-sm text-navy-800/55">
            {buses.length} {buses.length === 1 ? 'route' : 'routes'} · prices per seat
          </p>
        </div>

        {buses.length === 0 ? (
          <div className="mt-8 border border-dashed border-sand-300 bg-white px-6 py-14 text-center">
            <p className="font-display text-3xl italic text-brand-500">No buses listed for this route yet</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-navy-800/60">Try another route, or ask us — we can arrange private transfers anywhere in Nepal.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/buses" className="btn btn-dark">All routes</Link>
              <Link href="/contact?subject=Private%20transfer" className="btn btn-outline">Ask about a transfer</Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {buses.map((b) => (
              <RouteResult key={b.id} product={b} kind="bus" operator={b.supplier.name} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
