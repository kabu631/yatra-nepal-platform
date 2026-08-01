import type { Metadata } from 'next';
import Link from 'next/link';
import { catalogApi, type ProductCard } from '@/lib/api';
import FlightSearchBar from './flight-search-bar';
import HeroImage from '@/components/hero-image';

export const metadata: Metadata = { title: 'Flight Search — Yatra Nepal' };

type FlightType = 'domestic' | 'international';
type SP = { from?: string; to?: string; date?: string; type?: string; cabin?: string; passengers?: string };
interface Props { searchParams: Promise<SP> }

/* ── airport codes ── */
const AIRPORT_CODES: Record<string, string> = {
  Kathmandu: 'KTM', Pokhara: 'PKR', Bhairahawa: 'BWA', Bharatpur: 'BHR',
  Lukla: 'LUA', Jomsom: 'JMO', Biratnagar: 'BIR', Nepalgunj: 'KEP',
  Doha: 'DOH', Dubai: 'DXB', Delhi: 'DEL', Mumbai: 'BOM',
  Bangkok: 'BKK', Singapore: 'SIN', London: 'LHR', Kuala_Lumpur: 'KUL',
};
const INTL_CITIES = new Set(['Doha', 'Dubai', 'Delhi', 'Mumbai', 'Bangkok', 'Singapore', 'London', 'Kuala Lumpur', 'Hong Kong', 'Guangzhou']);

function getCode(city: string): string {
  return AIRPORT_CODES[city] ?? city.slice(0, 3).toUpperCase();
}

function isInternational(flight: ProductCard): boolean {
  if (flight.foreignPriceAmount && flight.foreignPriceAmount > 0) return true;
  const parts = flight.location.split(/\s+to\s+/i);
  const dest = parts[1]?.trim().replace(/\s*\(.*\)/, '') ?? '';
  return INTL_CITIES.has(dest);
}

/* ── simulated schedule ── */
const DEP_TIMES = ['06:00','07:25','08:15','09:00','10:30','11:45','13:20','14:00','15:50','17:00','18:30','20:00'];

function addMin(time: string, min: number): string {
  const [h, m] = time.split(':').map(Number);
  const t = h * 60 + m + min;
  return `${String(Math.floor(t / 60) % 24).padStart(2,'0')}:${String(t % 60).padStart(2,'0')}`;
}
function fmt12(t: string) {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${h >= 12 ? 'PM' : 'AM'}`;
}
function flightMins(d: number) { return Math.max(25, Math.round(d * 60 * 8)); }
function formatNPR(p: number) { return `NPR ${(p/100).toLocaleString('en-NP')}`; }

function FlightCard({ flight, idx, date }: { flight: ProductCard; idx: number; date?: string }) {
  const dep   = flight.departures[0];
  const seats = dep ? dep.totalSlots - dep.bookedSlots : flight.maxGroupSize;
  const depT  = DEP_TIMES[idx % DEP_TIMES.length];
  const mins  = flightMins(flight.durationDays);
  const arrT  = addMin(depT, mins);
  const isSold = seats === 0;

  const parts    = flight.location.split(/\s+to\s+/i);
  const fromCity = parts[0]?.trim() ?? 'Origin';
  const toCity   = parts[1]?.trim().replace(/\s*\(.*\)/,'') ?? 'Destination';

  const airlineM = flight.title.match(/\(([^)]+)\)/);
  const airline  = airlineM ? airlineM[1] : 'Nepal Airlines';
  const intl     = isInternational(flight);
  const dur      = mins < 60 ? `${mins}m` : `${Math.floor(mins/60)}h ${mins%60 ? (mins%60)+'m' : ''}`.trim();

  return (
    <div className={`bg-white rounded-none border transition-all overflow-hidden ${isSold ? 'border-gray-200 opacity-60' : 'border-gray-100 hover:border-sky-200 hover:shadow-lg'}`}>
      {/* Airline header */}
      <div className="flex items-center justify-between px-5 py-3 bg-gray-50/70 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-sky-100 flex items-center justify-center text-base">✈️</span>
          <div>
            <p className="text-sm font-bold text-gray-800">{airline}</p>
            <p className="text-[11px] text-gray-400">{intl ? 'International' : 'Domestic'} · Direct</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {intl && <span className="text-xs font-medium bg-purple-100 text-purple-700 px-2.5 py-0.5 rounded-none">Intl</span>}
          <span className="text-xs font-medium bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-none">Economy</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-0 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
        {/* Route */}
        <div className="flex-1 px-6 py-5 flex items-center gap-4">
          {/* Departure */}
          <div className="text-center min-w-[70px]">
            <p className="text-2xl font-extrabold text-gray-900 leading-none">{fmt12(depT)}</p>
            <p className="text-2xl font-black text-sky-600 mt-2 leading-none">{getCode(fromCity)}</p>
            <p className="text-xs text-gray-400 mt-1">{fromCity}</p>
            {date && <p className="text-[10px] text-gray-400 mt-0.5">{new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</p>}
          </div>

          {/* Flight path */}
          <div className="flex-1 flex flex-col items-center gap-1.5 px-2">
            <p className="text-xs font-bold text-gray-500">{dur}</p>
            <div className="w-full flex items-center">
              <div className="w-2 h-2 rounded-full border-2 border-sky-400 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-sky-200 mx-1 relative">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-sky-500 text-sm rotate-90">✈</span>
              </div>
              <div className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />
            </div>
            <p className="text-[10px] font-semibold text-green-600">Direct · No stops</p>
          </div>

          {/* Arrival */}
          <div className="text-center min-w-[70px]">
            <p className="text-2xl font-extrabold text-gray-900 leading-none">{fmt12(arrT)}</p>
            <p className="text-2xl font-black text-sky-600 mt-2 leading-none">{getCode(toCity)}</p>
            <p className="text-xs text-gray-400 mt-1">{toCity}</p>
          </div>
        </div>

        {/* Seats */}
        <div className="px-5 py-5 sm:w-32 shrink-0 flex sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-2">
          {isSold ? (
            <p className="text-sm font-bold text-[#FF5B00]">Sold out</p>
          ) : (
            <>
              <p className="text-lg font-black text-gray-900">{seats}</p>
              <p className="text-xs text-gray-400">seats left</p>
            </>
          )}
          {!isSold && seats <= 5 && (
            <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-none">Almost full</span>
          )}
        </div>

        {/* Price */}
        <div className="px-5 py-5 sm:w-44 shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-3">
          <div className="text-right">
            <p className="text-[11px] text-gray-400">per person</p>
            <p className="text-2xl font-extrabold text-gray-900 leading-none mt-0.5">{formatNPR(flight.priceAmount)}</p>
            {flight.foreignPriceAmount && flight.foreignPriceAmount > 0 && (
              <p className="text-xs text-gray-400 mt-1">≈ USD {Math.round(flight.foreignPriceAmount/100)}</p>
            )}
          </div>
          <Link
            href={`/catalog/${flight.slug}`}
            className={`px-5 py-2.5 rounded-none text-sm font-bold transition-colors whitespace-nowrap ${isSold ? 'bg-gray-100 text-gray-400 pointer-events-none' : 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm'}`}
          >
            {isSold ? 'Full' : 'Book Now →'}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default async function FlightsPage({ searchParams }: Props) {
  const sp   = await searchParams;
  const type = (sp.type === 'international' ? 'international' : 'domestic') as FlightType;
  const { from, to, date } = sp;

  const locationQuery = from && to ? `${from} to ${to}` : from || to || undefined;

  const result = await catalogApi.list({
    category: 'FLIGHT',
    location: locationQuery,
    limit: 50,
  }).catch(() => ({ data: [] as ProductCard[], meta: { total:0, page:1, limit:50, totalPages:0 } }));

  // Split into domestic / international
  const allFlights   = result.data;
  const domestic     = allFlights.filter((f) => !isInternational(f));
  const international = allFlights.filter((f) =>  isInternational(f));
  const shown = type === 'international' ? international : domestic;

  const POPULAR: Array<{ from: string; to: string; type: FlightType }> = [
    { from: 'Kathmandu', to: 'Pokhara',  type: 'domestic' },
    { from: 'Kathmandu', to: 'Lukla',    type: 'domestic' },
    { from: 'Pokhara',   to: 'Kathmandu',type: 'domestic' },
    { from: 'Kathmandu', to: 'Doha',     type: 'international' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="relative text-white overflow-hidden">
        {/* Gradient fallback */}
        <div className="absolute inset-0 bg-gradient-to-br from-sky-800 to-blue-950" />
        {/* Hero photo — falls back to gradient when file missing */}
        <HeroImage src="/hero/flights.jpg" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/20" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-20">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-4xl drop-shadow">✈️</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">Flight Search</h1>
              <p className="text-white/90 text-sm mt-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">Domestic & international flights from Nepal</p>
            </div>
          </div>

          {/* Search form (client component) */}
          <FlightSearchBar defaultFrom={from} defaultTo={to} defaultDate={date} defaultType={type} />

          {/* Popular routes */}
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs text-sky-300 self-center">Popular:</span>
            {POPULAR.map((r) => (
              <Link
                key={`${r.from}-${r.to}`}
                href={`/flights?from=${encodeURIComponent(r.from)}&to=${encodeURIComponent(r.to)}&type=${r.type}`}
                className="text-xs bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-none transition-colors backdrop-blur-sm"
              >
                {getCode(r.from)} → {getCode(r.to)}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 pb-12">
        {/* Summary + notice */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            {from && to ? (
              <h2 className="text-base font-bold text-gray-900">
                {getCode(from)} → {getCode(to)}
                <span className="text-gray-400 font-normal ml-1 text-sm">({from} → {to})</span>
                {date && <span className="text-gray-400 font-normal ml-2 text-sm">· {new Date(date).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</span>}
              </h2>
            ) : (
              <h2 className="text-base font-bold text-gray-900">
                All {type === 'international' ? 'international' : 'domestic'} flights
              </h2>
            )}
            <p className="text-sm text-gray-500 mt-0.5">{shown.length} flight{shown.length !== 1 ? 's' : ''} found</p>
          </div>
          <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-none px-4 py-2.5 flex items-center gap-2">
            <span>⚡</span> Real-time airline schedules coming soon
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="bg-white rounded-none border border-gray-100 p-16 text-center">
            <div className="text-5xl mb-4">✈️</div>
            <p className="font-semibold text-gray-700">No {type} flights found</p>
            <p className="text-sm text-gray-500 mt-1">
              {type === 'domestic' ? 'Try a different route or check international flights.' : 'Try domestic flights or a different route.'}
            </p>
            <Link
              href={`/flights?type=${type === 'domestic' ? 'international' : 'domestic'}`}
              className="inline-block mt-4 text-sm text-sky-600 hover:underline"
            >
              Switch to {type === 'domestic' ? 'International' : 'Domestic'} →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {shown.map((f, i) => <FlightCard key={f.id} flight={f} idx={i} date={date} />)}
          </div>
        )}
      </div>
    </div>
  );
}
