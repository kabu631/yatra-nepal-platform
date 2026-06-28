import Link from 'next/link';

const TRENDING = [
  {
    name:     'Everest Region',
    tagline:  'Trek to the roof of the world',
    detail:   'Home to the world\'s highest peak. Namche Bazaar, Tengboche monastery, and the iconic EBC trail.',
    emoji:    '⛰️',
    gradient: 'from-slate-700 to-slate-900',
    location: 'Khumbu',
    large:    true,
  },
  {
    name:     'Pokhara',
    tagline:  'Adventure & serenity by the lake',
    detail:   'Paragliding, boating on Phewa Lake, stunning Annapurna views.',
    emoji:    '🚣',
    gradient: 'from-sky-500 to-blue-700',
    location: 'Pokhara',
    large:    false,
  },
  {
    name:     'Chitwan',
    tagline:  'Jungle safari & wildlife',
    detail:   'One-horned rhinos, Bengal tigers, and elephant encounters.',
    emoji:    '🦏',
    gradient: 'from-green-600 to-emerald-800',
    location: 'Chitwan',
    large:    false,
  },
  {
    name:     'Mustang',
    tagline:  'Desert kingdom of Nepal',
    detail:   'Ancient caves, apple orchards, and the walled city of Lo Manthang.',
    emoji:    '🏜️',
    gradient: 'from-orange-500 to-red-700',
    location: 'Mustang',
    large:    false,
  },
  {
    name:     'Kathmandu Valley',
    tagline:  'UNESCO heritage & living culture',
    detail:   'Pashupatinath, Boudhanath, Swayambhunath — all within a day.',
    emoji:    '🛕',
    gradient: 'from-amber-500 to-orange-700',
    location: 'Kathmandu',
    large:    false,
  },
];

export default function HomeTrendingDestinations() {
  const [hero, ...rest] = TRENDING;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Trending Now</p>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Trending Places to Visit in Nepal</h2>
        <p className="text-sm text-gray-500 mt-1">Discover the most sought-after destinations this season</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
        {/* Large hero card — takes 2 cols on lg */}
        <Link
          href={`/catalog?location=${encodeURIComponent(hero.location)}`}
          className="group col-span-1 sm:col-span-2 lg:col-span-2 relative rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow"
          style={{ minHeight: '340px' }}
        >
          <div className={`absolute inset-0 bg-gradient-to-br ${hero.gradient}`} />
          <div className="absolute inset-0 flex flex-col justify-end p-7">
            <span className="text-6xl mb-4 drop-shadow-lg">{hero.emoji}</span>
            <div className="inline-flex items-center gap-2 bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full w-fit mb-3">
              🔥 Most popular
            </div>
            <h3 className="text-3xl font-extrabold text-white leading-tight mb-2">{hero.name}</h3>
            <p className="text-white/80 text-sm leading-relaxed mb-4">{hero.detail}</p>
            <span className="text-xs font-bold text-white/90 group-hover:text-white bg-white/15 group-hover:bg-white/25 px-4 py-2 rounded-full w-fit transition-colors">
              Explore {hero.name} →
            </span>
          </div>
        </Link>

        {/* Smaller cards — 3 cols on lg */}
        <div className="col-span-1 sm:col-span-2 lg:col-span-3 grid grid-cols-2 gap-4">
          {rest.map(({ name, tagline, emoji, gradient, location }) => (
            <Link
              key={name}
              href={`/catalog?location=${encodeURIComponent(location)}`}
              className="group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
              style={{ minHeight: '160px' }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
              <div className="absolute inset-0 flex flex-col justify-end p-4">
                <span className="text-3xl mb-2 drop-shadow">{emoji}</span>
                <h3 className="text-white font-extrabold text-base leading-tight">{name}</h3>
                <p className="text-white/75 text-xs mt-0.5 leading-snug line-clamp-2">{tagline}</p>
                <span className="text-[10px] font-semibold text-white/80 group-hover:text-white mt-2 transition-colors">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
