import Link from 'next/link';

const TRENDING = [
  {
    name:     'Everest Region',
    tagline:  'Trek to the roof of the world',
    detail:   'Home to Mount Everest. Namche Bazaar, Tengboche monastery, and the iconic EBC trail.',
    emoji:    '⛰️',
    gradient: 'from-slate-800 to-slate-950',
    location: 'Khumbu',
  },
  {
    name:     'Pokhara Valley',
    tagline:  'Serenity & paragliding by the lake',
    detail:   'Phewa Lake boating, World Peace Pagoda, and Annapurna sunrise.',
    emoji:    '🚣',
    gradient: 'from-sky-700 to-slate-900',
    location: 'Pokhara',
  },
  {
    name:     'Chitwan National Park',
    tagline:  'Jungle safari & wildlife safari',
    detail:   'One-horned rhinos, Bengal tigers, and Tharu cultural dances.',
    emoji:    '🦏',
    gradient: 'from-emerald-700 to-slate-900',
    location: 'Chitwan',
  },
  {
    name:     'Mustang Valley',
    tagline:  'Forbidden desert kingdom',
    detail:   'Ancient sky caves, apple orchards, and the walled city of Lo Manthang.',
    emoji:    '🏜️',
    gradient: 'from-amber-700 to-slate-900',
    location: 'Mustang',
  },
  {
    name:     'Kathmandu Valley',
    tagline:  'UNESCO heritage & temples',
    detail:   'Pashupatinath, Boudhanath, Swayambhunath — centuries of ancient art.',
    emoji:    '🛕',
    gradient: 'from-orange-700 to-slate-900',
    location: 'Kathmandu',
  },
];

export default function HomeTrendingDestinations() {
  const [hero, ...rest] = TRENDING;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#FF5B00]/20">
          Popular Destinations
        </div>
        <h2 className="text-2xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight">
          Trending Places to Visit in Nepal
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Discover the most sought-after trekking circuits, lake towns, and safari reserves
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 items-stretch">
        {/* Large featured hero destination card */}
        <Link
          href={`/catalog?location=${encodeURIComponent(hero.location)}`}
          className="group col-span-1 sm:col-span-2 lg:col-span-2 relative rounded-none overflow-hidden theme-card-shadow theme-card-hover border border-slate-200 min-h-[360px] flex flex-col justify-end p-8 text-left"
        >
          <div className={`absolute inset-0 bg-gradient-to-br ${hero.gradient}`} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#19284D] via-[#19284D]/40 to-transparent" />
          
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 bg-[#FF5B00] text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-none mb-3 shadow-md">
              #1 Most Popular
            </div>
            <h3 className="text-3xl sm:text-4xl font-heading font-bold text-white leading-tight mb-2 tracking-tight">
              {hero.name}
            </h3>
            <p className="text-slate-200 text-sm leading-relaxed mb-5 line-clamp-2">
              {hero.detail}
            </p>
            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-white bg-[#FF5B00] group-hover:bg-[#e05000] px-5 py-2.5 rounded-none transition-all duration-300 shadow-md uppercase tracking-wider">
              <span>Explore {hero.name}</span>
              <span>→</span>
            </span>
          </div>
        </Link>

        {/* 4 smaller destination cards */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-3 grid grid-cols-2 gap-5">
          {rest.map(({ name, tagline, gradient, location }) => (
            <Link
              key={name}
              href={`/catalog?location=${encodeURIComponent(location)}`}
              className="group relative rounded-none overflow-hidden theme-card-shadow theme-card-hover border border-slate-200 min-h-[175px] flex flex-col justify-end p-6 text-left"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
              <div className="absolute inset-0 bg-gradient-to-t from-[#19284D] via-[#19284D]/30 to-transparent" />
              
              <div className="relative z-10">
                <h3 className="text-white font-heading font-bold text-lg leading-snug group-hover:text-[#FF5B00] transition-colors">
                  {name}
                </h3>
                <p className="text-slate-200 text-xs mt-1 leading-snug line-clamp-1 font-normal">
                  {tagline}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FF5B00] mt-2.5 group-hover:translate-x-1 transition-transform uppercase tracking-wider">
                  <span>Discover Tours</span>
                  <span>→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
