import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import HotelSearchForm from '@/components/hotel-search-form';
import HeroImage from '@/components/hero-image';

export const metadata: Metadata = { title: 'Hotels in Nepal — Yatra Nepal' };

type SP = { location?: string; checkin?: string; checkout?: string; guests?: string };
interface Props { searchParams: Promise<SP> }

const STAR_RATINGS: Record<string, number> = {
  'boutique': 4,
  'lakeside': 4,
  'himalayan': 5,
  'oasis': 4,
  'resort': 5,
  'palace': 5,
  'inn': 3,
  'lodge': 3,
  'guest': 3,
};

function getStarRating(title: string): number {
  const lower = title.toLowerCase();
  for (const [key, stars] of Object.entries(STAR_RATINGS)) {
    if (lower.includes(key)) return stars;
  }
  return 4;
}

function formatNPR(paisa: number) {
  return `NPR ${(paisa / 100).toLocaleString('en-NP')}`;
}

function nightCount(checkin?: string, checkout?: string): number {
  if (!checkin || !checkout) return 1;
  const diff = new Date(checkout).getTime() - new Date(checkin).getTime();
  return Math.max(1, Math.round(diff / 86400000));
}

const AMENITIES = ['WiFi', 'Breakfast', 'Pool', 'Parking', 'Room Service', 'AC', 'Bar', 'Gym', 'Spa'];

function HotelCard({ hotel, idx, checkin, checkout, guests }: {
  hotel: ProductCard;
  idx: number;
  checkin?: string;
  checkout?: string;
  guests?: string;
}) {
  const dep    = hotel.departures[0];
  const rooms  = dep ? dep.totalSlots - dep.bookedSlots : hotel.maxGroupSize;
  const stars  = getStarRating(hotel.title);
  const nights = nightCount(checkin, checkout);
  const totalPrice = hotel.priceAmount * nights;
  const amenities = AMENITIES.slice(0, 4 + (idx % 3));

  const isSoldOut = rooms === 0;

  return (
    <div className={`bg-white rounded-none border ${isSoldOut ? 'border-gray-100 opacity-60' : 'border-gray-100 hover:border-rose-200 hover:shadow-md'} transition-all overflow-hidden flex flex-col sm:flex-row`}>
      {/* Image placeholder */}
      <div className="sm:w-52 h-48 sm:h-auto shrink-0 bg-gradient-to-br from-rose-400 to-pink-600 flex items-center justify-center relative">
        <span className="text-6xl opacity-70">🏨</span>
        <div className="absolute bottom-3 left-3 flex gap-0.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} className={`text-xs ${i < stars ? 'text-yellow-300' : 'text-white/30'}`}>★</span>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="flex-1 p-5 flex flex-col gap-3 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-gray-900 text-base line-clamp-1">{hotel.title}</h3>
            <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
              <span>📍</span>
              {hotel.location}
            </p>
          </div>
          {!isSoldOut && (
            <span className="shrink-0 text-xs font-medium bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-none">
              {rooms} rooms left
            </span>
          )}
          {isSoldOut && (
            <span className="shrink-0 text-xs font-medium bg-red-50 text-red-600 border border-red-200 px-2.5 py-1 rounded-none">Sold out</span>
          )}
        </div>

        {/* Amenities */}
        <div className="flex flex-wrap gap-1.5">
          {amenities.map((a) => (
            <span key={a} className="text-xs bg-gray-50 border border-gray-100 text-gray-600 px-2.5 py-1 rounded-none">
              {a}
            </span>
          ))}
        </div>

        {/* Dates & price row */}
        <div className="flex flex-wrap items-end justify-between gap-3 mt-auto">
          {checkin && checkout ? (
            <div className="text-xs text-gray-500 space-y-0.5">
              <p>
                <span className="font-medium text-gray-700">Check-in:</span>{' '}
                {new Date(checkin).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
              <p>
                <span className="font-medium text-gray-700">Check-out:</span>{' '}
                {new Date(checkout).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-gray-400">{nights} night{nights !== 1 ? 's' : ''} · {guests ?? 2} guest{Number(guests ?? 2) !== 1 ? 's' : ''}</p>
            </div>
          ) : (
            <p className="text-xs text-gray-400">Select dates to see total price</p>
          )}

          <div className="flex flex-col items-end gap-2">
            <div className="text-right">
              <p className="text-xs text-gray-400">per night / room</p>
              <p className="text-xl font-extrabold text-gray-900">{formatNPR(hotel.priceAmount)}</p>
              {nights > 1 && (
                <p className="text-xs text-gray-500 mt-0.5">Total: {formatNPR(totalPrice)} for {nights} nights</p>
              )}
            </div>
            <Link
              href={`/catalog/${hotel.slug}${checkin ? `?checkin=${checkin}&checkout=${checkout}&guests=${guests ?? 2}` : ''}`}
              className={`px-5 py-2.5 rounded-none text-sm font-bold transition-colors ${
                isSoldOut
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed pointer-events-none'
                  : 'bg-[#FF5B00] hover:bg-[#e05000] text-white'
              }`}
            >
              {isSoldOut ? 'Full' : 'View Rooms'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function HotelsPage({ searchParams }: Props) {
  const { location, checkin, checkout, guests } = await searchParams;

  const result = await catalogApi.list({
    category: 'HOTEL',
    location: location || undefined,
    limit: 50,
  }).catch(() => ({ data: [] as ProductCard[], meta: { total: 0, page: 1, limit: 50, totalPages: 0 } }));

  const hotels = result.data;

  const POPULAR_DESTINATIONS = ['Pokhara', 'Kathmandu', 'Chitwan', 'Nagarkot', 'Lumbini'];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="relative text-white overflow-hidden">
        {/* Gradient fallback */}
        <div className="absolute inset-0 bg-gradient-to-br from-rose-700 to-pink-900" />
        <HeroImage src="/hero/hotels.jpg" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/20" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-4xl drop-shadow">🏨</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">Hotels in Nepal</h1>
              <p className="text-white/90 text-sm mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">Boutique stays, lakeside resorts & mountain retreats</p>
            </div>
          </div>

          <div className="bg-white rounded-none p-5 shadow-xl">
            <HotelSearchForm
              defaultLocation={location}
              defaultCheckin={checkin}
              defaultCheckout={checkout}
              defaultGuests={guests}
            />
          </div>

          {/* Popular destinations */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs text-rose-300 self-center">Popular:</span>
            {POPULAR_DESTINATIONS.map((d) => (
              <Link
                key={d}
                href={`/hotels?location=${encodeURIComponent(d)}`}
                className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-none transition-colors"
              >
                {d}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {location ? `Hotels in ${location}` : 'All available hotels'}
              {checkin && checkout && (
                <span className="text-gray-500 font-normal ml-2 text-sm">
                  · {new Date(checkin).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                  {' – '}
                  {new Date(checkout).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                </span>
              )}
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">{hotels.length} hotel{hotels.length !== 1 ? 's' : ''} found</p>
          </div>
        </div>

        {hotels.length === 0 ? (
          <div className="bg-white rounded-none border border-gray-100 p-16 text-center">
            <div className="text-5xl mb-4">🏨</div>
            <p className="font-semibold text-gray-700">No hotels found</p>
            <p className="text-sm text-gray-500 mt-1">Try a different destination or leave empty to see all hotels</p>
            <Link href="/hotels" className="inline-block mt-4 text-sm text-[#FF5B00] hover:underline">View all hotels</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {hotels.map((hotel, idx) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                idx={idx}
                checkin={checkin}
                checkout={checkout}
                guests={guests}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
