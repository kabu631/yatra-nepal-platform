import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import { heroImage } from '@/lib/hero-images';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import { airlineFromTitle, cityCode, isInternationalRoute, parseRoute } from '@/lib/routes';
import PageHero from '@/components/ui/page-hero';
import ServiceSearch from '@/components/transport/service-search';
import RouteResult from '@/components/transport/route-result';

type SP = { from?: string; to?: string; date?: string; return?: string; type?: string; cabin?: string; passengers?: string };
interface Props {
  searchParams: Promise<SP>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  return pageMetadata({
    title: sp.from && sp.to ? `Flights ${sp.from} to ${sp.to}` : 'Flights in Nepal — domestic & international',
    description: 'Book scenic domestic flights to Pokhara, Lukla and Jomsom, plus international connections from Kathmandu — with verified operators and secure payment.',
    path: '/flights',
    noIndex: Boolean(sp.from || sp.to || sp.date),
  });
}

const POPULAR: Array<{ from: string; to: string; type: 'domestic' | 'international' }> = [
  { from: 'Kathmandu', to: 'Pokhara', type: 'domestic' },
  { from: 'Kathmandu', to: 'Lukla', type: 'domestic' },
  { from: 'Pokhara', to: 'Jomsom', type: 'domestic' },
  { from: 'Kathmandu', to: 'Delhi', type: 'international' },
  { from: 'Kathmandu', to: 'Doha', type: 'international' },
];

export default async function FlightsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const scope = sp.type === 'international' ? 'international' : 'domestic';
  const query = sp.from && sp.to ? `${sp.from} to ${sp.to}` : sp.to || sp.from || undefined;

  const { data } = await catalogApi
    .list({ category: 'FLIGHT', location: query, limit: 50 })
    .catch(() => ({ data: [] as ProductCard[] }));

  const flights = data.filter((f) => isInternationalRoute(parseRoute(f.location)) === (scope === 'international'));
  const hero = await heroImage('flights');

  return (
    <>
      <PageHero
        eyebrow="Flights"
        title={<>Fly <span className="serif-accent text-brand-400">above</span> the Himalaya</>}
        description="Mountain hops to Lukla, Pokhara and Jomsom, and international connections from Kathmandu."
        image={hero ? { src: hero, alt: 'Flying over the Himalaya' } : photos.planeWingDawn}
        breadcrumbs={[{ name: 'Flights', href: '/flights' }]}
      >
        <div className="max-w-5xl">
          <ServiceSearch
            tab="flights"
            defaults={{
              from: sp.from,
              to: sp.to,
              date: sp.date,
              returnDate: sp.return,
              scope,
              cabin: sp.cabin,
              passengers: sp.passengers ? Number(sp.passengers) : undefined,
            }}
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-[0.16em] text-white/50">Popular</span>
          {POPULAR.map((r) => (
            <Link
              key={`${r.from}-${r.to}`}
              href={`/flights?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}&type=${r.type}`}
              className="border border-white/25 px-3 py-1.5 font-bold text-white/85 backdrop-blur-sm transition-colors hover:border-white hover:text-white"
            >
              {cityCode(r.from)} → {cityCode(r.to)}
            </Link>
          ))}
        </div>
      </PageHero>

      <section className="container-x py-12 lg:py-16" aria-labelledby="flight-results">
        <div className="flex flex-col gap-4 border-b border-sand-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="flight-results" className="text-2xl font-extrabold text-navy-800">
              {sp.from && sp.to ? `${sp.from} → ${sp.to}` : `${scope === 'international' ? 'International' : 'Domestic'} flights`}
            </h2>
            <p className="mt-1 text-sm text-navy-800/55">
              {flights.length} {flights.length === 1 ? 'route' : 'routes'} · prices per seat, taxes included
            </p>
          </div>
          <div className="flex border border-sand-300 text-[11px] font-extrabold uppercase tracking-[0.12em]">
            {(['domestic', 'international'] as const).map((s) => (
              <Link
                key={s}
                href={`/flights?type=${s}`}
                aria-current={scope === s ? 'page' : undefined}
                className={`px-4 py-2.5 ${scope === s ? 'bg-navy-800 text-white' : 'text-navy-800/60 hover:text-navy-800'}`}
              >
                {s}
              </Link>
            ))}
          </div>
        </div>

        {flights.length === 0 ? (
          <div className="mt-8 border border-dashed border-sand-300 bg-white px-6 py-14 text-center">
            <p className="font-display text-3xl italic text-brand-500">No flights listed here yet</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-navy-800/60">
              We add routes as airlines confirm seats. Tell us where and when you want to fly and our team will find you a fare.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/contact?subject=${encodeURIComponent(`Flight ${sp.from ?? ''} to ${sp.to ?? ''}`.trim())}`} className="btn btn-primary">Request a fare</Link>
              <Link href={`/flights?type=${scope === 'domestic' ? 'international' : 'domestic'}`} className="btn btn-outline">
                See {scope === 'domestic' ? 'international' : 'domestic'} flights
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {flights.map((f) => (
              <RouteResult key={f.id} product={f} kind="flight" operator={airlineFromTitle(f.title) ?? f.supplier.name} badge={scope === 'international' ? 'International' : 'Domestic'} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
