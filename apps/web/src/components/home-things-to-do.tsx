import Link from 'next/link';

const ACTIVITIES = [
  {
    category: 'TREKKING',
    label:    'Trekking',
    desc:     'From easy hill walks to legendary multi-week trails like EBC and Annapurna',
    svgPath:  'M13 7h8m0 0v8m0-8l-8 8-4-4-6 6',
  },
  {
    category: 'EXPEDITION',
    label:    'Expeditions',
    desc:     'Summit the great 8000m peaks with experienced high-altitude guides',
    svgPath:  'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z',
  },
  {
    category: 'ADVENTURE',
    label:    'Adventure Activities',
    desc:     'Paragliding, bungee jumping, white-water rafting and more',
    svgPath:  'M13 10V3L4 14h7v7l9-11h-7z',
  },
  {
    category: 'SPIRITUAL_CULTURAL',
    label:    'Spiritual & Cultural',
    desc:     'Ancient temples, meditation retreats and vibrant local festivals',
    svgPath:  'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11m0 0h4m-4 0H9m4 0V7m0 0h4m-4 0H9',
  },
  {
    category: 'TOUR_TRAVEL',
    label:    'Tours & Travel',
    desc:     'City tours, wildlife safaris, lake trips and day excursions',
    svgPath:  'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
  },
  {
    category: 'TOUR_PACKAGE',
    label:    'Curated Packages',
    desc:     'All-inclusive multi-day itineraries — flights, stays, guides bundled',
    svgPath:  'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  },
];

export default function HomeThingsToDo() {
  return (
    <section className="bg-[#F5F7FA] border-t border-slate-200 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#FF5B00]/20">
              Unforgettable Experiences
            </div>
            <h2 className="text-2xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight">
              Things to Do in Nepal
            </h2>
            <p className="text-sm text-slate-500 mt-1">From 8,000m Himalayan summits to dense jungle safaris — explore extraordinary adventures</p>
          </div>
          <Link href="/catalog" className="hidden sm:block text-sm font-extrabold text-[#FF5B00] hover:underline whitespace-nowrap uppercase tracking-wider">
            Explore All →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ACTIVITIES.map(({ category, label, desc, svgPath }) => (
            <Link
              key={category}
              href={`/catalog?category=${category}`}
              className="group flex items-start gap-4 p-6 rounded-none bg-white border border-slate-200 theme-card-shadow theme-card-hover transition-all"
            >
              <div className="bg-[#FFF4EE] text-[#FF5B00] rounded-none p-3.5 shrink-0 border border-[#FF5B00]/20">
                <svg className="w-6 h-6 text-[#FF5B00]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={svgPath} />
                </svg>
              </div>
              <div>
                <h3 className="font-heading font-bold text-[#19284D] group-hover:text-[#FF5B00] transition-colors mb-1 text-base">
                  {label}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-2">{desc}</p>
                <span className="text-xs font-extrabold text-[#FF5B00] uppercase tracking-wider group-hover:underline inline-flex items-center gap-1">
                  <span>Explore</span>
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
