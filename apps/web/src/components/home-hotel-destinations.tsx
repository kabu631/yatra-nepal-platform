import Link from 'next/link';

const DESTINATIONS = [
  { name: 'Kathmandu',  tagline: 'Capital & UNESCO heritage',  emoji: '🏛️', gradient: 'from-amber-600 to-slate-900', location: 'Kathmandu' },
  { name: 'Pokhara',    tagline: 'Lakeside luxury resorts',     emoji: '⛵', gradient: 'from-sky-600 to-slate-900',   location: 'Pokhara'   },
  { name: 'Chitwan',    tagline: 'Jungle eco-lodges & safari',  emoji: '🐘', gradient: 'from-emerald-600 to-slate-900',location: 'Chitwan'   },
  { name: 'Nagarkot',   tagline: 'Himalayan view boutique stay',emoji: '🌄', gradient: 'from-rose-600 to-slate-900',   location: 'Nagarkot'  },
  { name: 'Lumbini',    tagline: 'Peaceful spiritual retreats',  emoji: '☸️', gradient: 'from-yellow-600 to-slate-900', location: 'Lumbini'   },
  { name: 'Bhaktapur',  tagline: 'Authentic Newari homestays',  emoji: '🏯', gradient: 'from-orange-600 to-slate-900', location: 'Bhaktapur' },
];

export default function HomeHotelDestinations() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#FF5B00]/20">
            Handpicked Stays
          </div>
          <h2 className="text-2xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight">
            Top Hotel Destinations
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Boutique hotels, mountain lodges, and luxury lake resorts
          </p>
        </div>
        <Link
          href="/catalog?category=HOTEL"
          className="hidden sm:inline-flex items-center gap-1 text-sm font-extrabold text-[#FF5B00] hover:underline whitespace-nowrap uppercase tracking-wider"
        >
          <span>Browse All Stays</span>
          <span>→</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {DESTINATIONS.map(({ name, tagline, gradient, location }) => (
          <Link
            key={name}
            href={`/catalog?category=HOTEL&location=${encodeURIComponent(location)}`}
            className="group relative rounded-none overflow-hidden theme-card-shadow theme-card-hover border border-slate-200 p-6 flex flex-col items-center justify-center text-center text-white min-h-[140px]"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
            <div className="absolute inset-0 bg-[#19284D]/40 group-hover:bg-[#19284D]/10 transition-colors" />

            <div className="relative z-10">
              <h3 className="font-heading font-bold text-white text-lg leading-tight">
                {name}
              </h3>
              <p className="text-slate-200 text-[11px] mt-1 leading-tight font-normal line-clamp-1 uppercase tracking-wider">
                {tagline}
              </p>
            </div>
          </Link>
        ))}
      </div>

      <Link
        href="/catalog?category=HOTEL"
        className="sm:hidden mt-6 block text-center text-sm font-extrabold text-[#FF5B00] hover:underline uppercase tracking-wider"
      >
        Browse All Stays →
      </Link>
    </section>
  );
}
