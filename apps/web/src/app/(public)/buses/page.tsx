import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import TransportSearchForm from '@/components/transport-search-form';
import HeroImage from '@/components/hero-image';

export const metadata: Metadata = { title: 'Bus Tickets — Yatra Nepal' };

type SP = { from?: string; to?: string; date?: string };
interface Props { searchParams: Promise<SP> }

/* ── Simulated departure schedules (until real operator API) ── */
const BUS_TIMES = ['05:30', '06:00', '07:00', '07:30', '08:00', '09:30', '12:00', '14:00', '18:00', '20:00', '21:00', '22:00'];
const BUS_TYPES = ['Deluxe AC', 'Tourist AC', 'Hiace', 'Hiace VIP', 'Night Sleeper', 'Semi-Sleeper'];

function parseDurationHours(durationDays: number) {
  const hours = durationDays * 8;
  return `${hours}h`;
}

function addHours(time: string, durationDays: number): string {
  const [h, m] = time.split(':').map(Number);
  const totalMin = h * 60 + m + durationDays * 60 * 7;
  const arrH = Math.floor(totalMin / 60) % 24;
  const arrM = totalMin % 60;
  return `${String(arrH).padStart(2, '0')}:${String(arrM).padStart(2, '0')}`;
}

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}

function slotsLeft(dep: ProductCard['departures'][0]): number {
  return dep.totalSlots - dep.bookedSlots;
}

function formatNPR(paisa: number) {
  return `NPR ${(paisa / 100).toLocaleString('en-NP')}`;
}

function BusResultCard({
  bus,
  idx,
  date,
}: {
  bus: ProductCard;
  idx: number;
  date?: string;
}) {
  const dep = bus.departures[0];
  const seats = dep ? slotsLeft(dep) : bus.maxGroupSize;
  const depTime = BUS_TIMES[idx % BUS_TIMES.length];
  const arrTime = addHours(depTime, bus.durationDays);
  const busType = BUS_TYPES[idx % BUS_TYPES.length];
  const isSoldOut = seats === 0;

  return (
    <div className={`bg-white rounded-none border ${isSoldOut ? 'border-gray-200 opacity-60' : 'border-gray-100 hover:border-[#FF5B00]/30 hover:shadow-md'} transition-all p-0 overflow-hidden`}>
      {/* Header strip */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-50 bg-gray-50/60">
        <div className="flex items-center gap-2">
          <span className="text-lg">🚌</span>
          <span className="text-sm font-semibold text-gray-700 line-clamp-1">{bus.title}</span>
        </div>
        <span className="text-xs font-medium px-2 py-0.5 rounded-none bg-indigo-100 text-indigo-700">{busType}</span>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 px-5 py-4">
        {/* Route & timing */}
        <div className="flex-1 flex items-center gap-3 min-w-0">
          {/* Dep */}
          <div className="text-center shrink-0">
            <p className="text-xl font-bold text-gray-900">{formatTime(depTime)}</p>
            <p className="text-xs text-gray-500 mt-0.5 max-w-[80px] line-clamp-1">
              {bus.location.split(/\s+to\s+/i)[0]?.trim() ?? 'Origin'}
            </p>
          </div>

          {/* Arrow */}
          <div className="flex-1 flex flex-col items-center gap-1 min-w-0">
            <p className="text-xs text-gray-400 font-medium">{parseDurationHours(bus.durationDays)}</p>
            <div className="w-full flex items-center gap-1">
              <div className="w-2 h-2 rounded-full border-2 border-indigo-400 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-indigo-200" />
              <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
            </div>
            {date && <p className="text-xs text-gray-400">{new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>}
          </div>

          {/* Arr */}
          <div className="text-center shrink-0">
            <p className="text-xl font-bold text-gray-900">{formatTime(arrTime)}</p>
            <p className="text-xs text-gray-500 mt-0.5 max-w-[80px] line-clamp-1">
              {bus.location.split(/\s+to\s+/i)[1]?.trim() ?? 'Destination'}
            </p>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-14 bg-gray-100 shrink-0" />

        {/* Seat info */}
        <div className="sm:w-32 shrink-0 text-center sm:text-left">
          {isSoldOut ? (
            <p className="text-sm font-semibold text-[#FF5B00]">Sold out</p>
          ) : (
            <>
              <p className="text-sm font-bold text-gray-900">{seats} seats</p>
              <p className="text-xs text-gray-400">available</p>
            </>
          )}
          <p className="text-xs text-gray-400 mt-1">💺 {bus.maxGroupSize} total</p>
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px h-14 bg-gray-100 shrink-0" />

        {/* Price + CTA */}
        <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-3 sm:gap-1">
          <div className="text-right">
            <p className="text-xs text-gray-400">per seat</p>
            <p className="text-lg font-extrabold text-gray-900">{formatNPR(bus.priceAmount)}</p>
          </div>
          <Link
            href={`/catalog/${bus.slug}`}
            className={`px-5 py-2.5 rounded-none text-sm font-bold transition-colors ${
              isSoldOut
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed pointer-events-none'
                : 'bg-[#FF5B00] hover:bg-[#e05000] text-white'
            }`}
          >
            {isSoldOut ? 'Full' : 'Book Now'}
          </Link>
        </div>
      </div>

      {/* Amenities */}
      <div className="px-5 py-2.5 border-t border-gray-50 flex flex-wrap gap-3 text-xs text-gray-500">
        <span>❄️ AC</span>
        <span>🔌 Charging</span>
        <span>💧 Water</span>
        {busType.includes('Night') || busType.includes('Sleeper') ? <span>🛏 Reclining seats</span> : <span>💺 Regular seats</span>}
      </div>
    </div>
  );
}

export default async function BusesPage({ searchParams }: Props) {
  const { from, to, date } = await searchParams;

  const locationQuery = from && to
    ? `${from} to ${to}`
    : from || to || undefined;

  const result = await catalogApi.list({
    category: 'BUS',
    location: locationQuery,
    limit: 50,
  }).catch(() => ({ data: [] as ProductCard[], meta: { total: 0, page: 1, limit: 50, totalPages: 0 } }));

  const buses = result.data;

  const POPULAR_ROUTES = [
    { from: 'Kathmandu', to: 'Pokhara' },
    { from: 'Kathmandu', to: 'Chitwan' },
    { from: 'Pokhara', to: 'Kathmandu' },
    { from: 'Kathmandu', to: 'Lumbini' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero search bar */}
      <div className="relative text-white overflow-hidden">
        {/* Gradient fallback */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-800 to-violet-900" />
        <HeroImage src="/hero/buses.jpg" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/20" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-4xl drop-shadow">🚌</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">Bus Tickets</h1>
              <p className="text-white/90 text-sm mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">Book tourist & luxury buses across Nepal</p>
            </div>
          </div>

          <div className="bg-white rounded-none p-5 shadow-xl">
            <TransportSearchForm
              mode="bus"
              defaultFrom={from}
              defaultTo={to}
              defaultDate={date}
            />
          </div>

          {/* Popular routes */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs text-indigo-300 self-center">Popular:</span>
            {POPULAR_ROUTES.map((r) => (
              <Link
                key={`${r.from}-${r.to}`}
                href={`/buses?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}`}
                className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-none transition-colors"
              >
                {r.from} → {r.to}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6">
        {/* Summary bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            {from && to ? (
              <h2 className="text-base font-bold text-gray-900">
                {from} → {to}
                {date && (
                  <span className="text-gray-500 font-normal ml-2 text-sm">
                    · {new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                  </span>
                )}
              </h2>
            ) : (
              <h2 className="text-base font-bold text-gray-900">All available buses</h2>
            )}
            <p className="text-sm text-gray-500 mt-0.5">
              {buses.length} {buses.length === 1 ? 'bus' : 'buses'} found
            </p>
          </div>

          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-none px-4 py-2.5 flex items-center gap-2">
            <span>⚡</span>
            Real-time schedules from operator API coming soon
          </div>
        </div>

        {buses.length === 0 ? (
          <div className="bg-white rounded-none border border-gray-100 p-16 text-center">
            <div className="text-5xl mb-4">🚌</div>
            <p className="font-semibold text-gray-700">No buses found</p>
            <p className="text-sm text-gray-500 mt-1">Try different cities or leave the route empty to see all buses</p>
            <Link href="/buses" className="inline-block mt-4 text-sm text-[#FF5B00] hover:underline">View all buses</Link>
          </div>
        ) : (
          <div className="space-y-4 pb-12">
            {buses.map((bus, idx) => (
              <BusResultCard key={bus.id} bus={bus} idx={idx} date={date} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
