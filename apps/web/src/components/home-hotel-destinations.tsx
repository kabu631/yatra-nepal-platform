import Link from 'next/link';

const DESTINATIONS = [
  { name: 'Kathmandu',  tagline: 'The capital & cultural heart',  emoji: '🏛️', gradient: 'from-amber-500  to-orange-600', location: 'Kathmandu' },
  { name: 'Pokhara',    tagline: 'Lakeside views & adventures',   emoji: '⛵', gradient: 'from-sky-400    to-blue-600',   location: 'Pokhara'   },
  { name: 'Chitwan',    tagline: 'Jungle lodges & wildlife',      emoji: '🐘', gradient: 'from-green-500  to-emerald-700',location: 'Chitwan'   },
  { name: 'Nagarkot',   tagline: 'Himalayan sunrise panoramas',   emoji: '🌄', gradient: 'from-rose-400   to-pink-600',   location: 'Nagarkot'  },
  { name: 'Lumbini',    tagline: 'Birthplace of the Buddha',      emoji: '☸️', gradient: 'from-yellow-400 to-amber-600', location: 'Lumbini'   },
  { name: 'Bhaktapur',  tagline: 'Medieval Newari architecture',  emoji: '🏯', gradient: 'from-red-500    to-rose-700',   location: 'Bhaktapur' },
];

export default function HomeHotelDestinations() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Accommodation</p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Browse Top Hotels in Top Locations</h2>
          <p className="text-sm text-gray-500 mt-1">Premium stays across Nepal's most popular destinations</p>
        </div>
        <Link href="/catalog?category=HOTEL" className="hidden sm:block text-sm font-semibold text-red-600 hover:underline whitespace-nowrap">
          All hotels →
        </Link>
      </div>

      <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {DESTINATIONS.map(({ name, tagline, emoji, gradient, location }) => (
          <Link
            key={name}
            href={`/catalog?category=HOTEL&location=${encodeURIComponent(location)}`}
            className="group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
          >
            <div className={`bg-gradient-to-br ${gradient} aspect-[4/3] flex flex-col items-center justify-center p-3`}>
              <span className="text-4xl mb-2 drop-shadow">{emoji}</span>
              <h3 className="text-white font-bold text-sm text-center leading-tight">{name}</h3>
              <p className="text-white/75 text-[10px] text-center mt-0.5 leading-snug hidden sm:block">{tagline}</p>
            </div>
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-2xl" />
          </Link>
        ))}
      </div>

      <Link href="/catalog?category=HOTEL" className="sm:hidden mt-4 block text-center text-sm font-semibold text-red-600 hover:underline">
        Browse all hotels →
      </Link>
    </section>
  );
}
