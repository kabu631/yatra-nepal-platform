import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import { availableSlots, formatShortDate, fromPrice } from '@/lib/format';
import { heroImage } from '@/lib/hero-images';
import { productImage } from '@/lib/imagery';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import SmartImage from '@/components/ui/smart-image';
import Price from '@/components/ui/price';
import RatingSummary from '@/components/ui/rating';
import WishlistButton from '@/components/wishlist-button';
import ServiceSearch from '@/components/transport/service-search';

type SP = { location?: string; checkin?: string; checkout?: string; guests?: string };
interface Props {
  searchParams: Promise<SP>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  return pageMetadata({
    title: sp.location ? `Hotels in ${sp.location}` : 'Hotels & lodges in Nepal',
    description: 'Heritage hotels in Kathmandu, lakeside resorts in Pokhara, jungle lodges in Chitwan and mountain teahouses — book securely with local operators.',
    path: '/hotels',
    noIndex: Boolean(sp.location || sp.checkin || sp.checkout),
  });
}

const DESTINATIONS = ['Pokhara', 'Kathmandu', 'Chitwan', 'Nagarkot', 'Lumbini'];

function nights(checkin?: string, checkout?: string): number {
  if (!checkin || !checkout) return 0;
  const diff = (Date.parse(checkout) - Date.parse(checkin)) / 86_400_000;
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff) : 0;
}

function HotelResult({ hotel, stay, query }: { hotel: ProductCard; stay: number; query: string }) {
  const image = productImage(hotel);
  const price = fromPrice(hotel);
  const next = hotel.departures[0];
  const rooms = next ? availableSlots(next.totalSlots, next.bookedSlots) : null;

  return (
    <article className="zoom-parent group grid overflow-hidden border border-sand-200 bg-white transition-shadow hover:shadow-card sm:grid-cols-[18rem_1fr]">
      <div className="relative aspect-[4/3] overflow-hidden bg-navy-800 sm:aspect-auto sm:min-h-56">
        <SmartImage src={image.src} fallback={image.fallback} alt={image.alt} fill sizes="(min-width: 640px) 18rem, 100vw" className="zoom-img object-cover" />
        <WishlistButton packageId={hotel.id} className="absolute right-3 top-3" />
      </div>
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-600">{hotel.location}</p>
          <h3 className="mt-1 text-xl font-extrabold leading-snug text-navy-800">
            <Link href={`/catalog/${hotel.slug}${query}`} className="hover:text-brand-600">{hotel.title}</Link>
          </h3>
          <RatingSummary rating={hotel.rating} className="mt-2 text-navy-800" />
          {hotel.highlights.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {hotel.highlights.slice(0, 5).map((h) => (
                <li key={h} className="border border-sand-200 bg-sand-50 px-2 py-0.5 text-[11px] font-semibold text-navy-800/65">{h}</li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-navy-800/55">
            {next ? <>Available from {formatShortDate(next.startDate)}</> : 'Dates on request'}
            {rooms !== null && rooms > 0 && rooms <= 5 && <span className="font-bold text-brand-600"> · only {rooms} rooms left</span>}
          </p>
        </div>
        <div className="flex items-end justify-between gap-4 border-t border-sand-100 pt-4 sm:flex-col sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div className="sm:text-right">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">Per night from</p>
            <p className="text-2xl font-extrabold tracking-tight text-navy-800">
              <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
            </p>
            {stay > 1 && (
              <p className="text-xs text-navy-800/55">
                {stay} nights: <Price local={price.local * stay} localCurrency={price.localCurrency} foreign={price.foreign !== null ? price.foreign * stay : null} />
              </p>
            )}
          </div>
          <Link href={`/catalog/${hotel.slug}${query}`} className="btn btn-primary !px-5 !py-3">
            View stay
          </Link>
        </div>
      </div>
    </article>
  );
}

export default async function HotelsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const { data: hotels } = await catalogApi
    .list({ category: 'HOTEL', location: sp.location?.trim() || undefined, limit: 50 })
    .catch(() => ({ data: [] as ProductCard[] }));

  const stay = nights(sp.checkin, sp.checkout);
  const carry = new URLSearchParams();
  if (sp.checkin) carry.set('checkin', sp.checkin);
  if (sp.checkout) carry.set('checkout', sp.checkout);
  if (sp.guests) carry.set('guests', sp.guests);
  const query = carry.size ? `?${carry.toString()}` : '';
  const hero = await heroImage('hotels');

  return (
    <>
      <PageHero
        eyebrow="Hotels & lodges"
        title={<>Stay somewhere <span className="serif-accent text-brand-400">extraordinary</span></>}
        description="Heritage hotels, lakeside resorts, jungle lodges and warm mountain teahouses."
        image={hero ? { src: hero, alt: 'Hotel room with a mountain view' } : photos.luxurySuite}
        breadcrumbs={[{ name: 'Hotels', href: '/hotels' }]}
      >
        <div className="max-w-5xl">
          <ServiceSearch
            tab="hotels"
            defaults={{ location: sp.location, checkIn: sp.checkin, checkOut: sp.checkout, guests: sp.guests ? Number(sp.guests) : undefined }}
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-[0.16em] text-white/50">Popular</span>
          {DESTINATIONS.map((d) => (
            <Link key={d} href={`/hotels?location=${encodeURIComponent(d)}`} className="border border-white/25 px-3 py-1.5 font-bold text-white/85 backdrop-blur-sm transition-colors hover:border-white hover:text-white">
              {d}
            </Link>
          ))}
        </div>
      </PageHero>

      <section className="container-x py-12 lg:py-16" aria-labelledby="hotel-results">
        <div className="border-b border-sand-200 pb-5">
          <h2 id="hotel-results" className="text-2xl font-extrabold text-navy-800">{sp.location ? `Stays in ${sp.location}` : 'All stays'}</h2>
          <p className="mt-1 text-sm text-navy-800/55">
            {hotels.length} {hotels.length === 1 ? 'property' : 'properties'}
            {stay > 0 && ` · ${stay} night${stay === 1 ? '' : 's'}`}
          </p>
        </div>

        {hotels.length === 0 ? (
          <div className="mt-8 border border-dashed border-sand-300 bg-white px-6 py-14 text-center">
            <p className="font-display text-3xl italic text-brand-500">No stays listed here yet</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-navy-800/60">Try another destination, or tell us your dates and we&apos;ll recommend somewhere lovely.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/hotels" className="btn btn-dark">All stays</Link>
              <Link href="/contact?subject=Hotel%20recommendation" className="btn btn-outline">Ask for a recommendation</Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {hotels.map((h) => (
              <HotelResult key={h.id} hotel={h} stay={stay} query={query} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
