import Link from 'next/link';

const ACTIVITIES = [
  {
    category: 'TREKKING',
    label:    'Trekking',
    emoji:    '🥾',
    desc:     'From easy hill walks to legendary multi-week trails like EBC and Annapurna',
    color:    'bg-green-50  hover:bg-green-100  border-green-100  text-green-800',
    iconBg:   'bg-green-100',
  },
  {
    category: 'EXPEDITION',
    label:    'Expeditions',
    emoji:    '⛰️',
    desc:     'Summit the great 8000m peaks with experienced high-altitude guides',
    color:    'bg-purple-50 hover:bg-purple-100 border-purple-100 text-purple-800',
    iconBg:   'bg-purple-100',
  },
  {
    category: 'ADVENTURE',
    label:    'Adventure Activities',
    emoji:    '🧗',
    desc:     'Paragliding, bungee jumping, white-water rafting and more',
    color:    'bg-orange-50 hover:bg-orange-100 border-orange-100 text-orange-800',
    iconBg:   'bg-orange-100',
  },
  {
    category: 'SPIRITUAL_CULTURAL',
    label:    'Spiritual & Cultural',
    emoji:    '🛕',
    desc:     'Ancient temples, meditation retreats and vibrant local festivals',
    color:    'bg-amber-50  hover:bg-amber-100  border-amber-100  text-amber-800',
    iconBg:   'bg-amber-100',
  },
  {
    category: 'TOUR_TRAVEL',
    label:    'Tours & Travel',
    emoji:    '🚌',
    desc:     'City tours, wildlife safaris, lake trips and day excursions',
    color:    'bg-teal-50   hover:bg-teal-100   border-teal-100   text-teal-800',
    iconBg:   'bg-teal-100',
  },
  {
    category: 'TOUR_PACKAGE',
    label:    'Curated Packages',
    emoji:    '🗺️',
    desc:     'All-inclusive multi-day itineraries — flights, stays, guides bundled',
    color:    'bg-blue-50   hover:bg-blue-100   border-blue-100   text-blue-800',
    iconBg:   'bg-blue-100',
  },
];

export default function HomeThingsToDo() {
  return (
    <section className="bg-white border-t border-gray-100 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-red-600 mb-1">Experiences</p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">Things to Do in Nepal</h2>
            <p className="text-sm text-gray-500 mt-1">From 8,000m peaks to jungle safaris — Nepal has it all</p>
          </div>
          <Link href="/catalog" className="hidden sm:block text-sm font-semibold text-red-600 hover:underline whitespace-nowrap">
            Explore all →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACTIVITIES.map(({ category, label, emoji, desc, color, iconBg }) => (
            <Link
              key={category}
              href={`/catalog?category=${category}`}
              className={`group flex items-start gap-4 p-5 rounded-2xl border transition-all ${color}`}
            >
              <div className={`${iconBg} rounded-xl p-3 shrink-0 text-2xl`}>
                {emoji}
              </div>
              <div>
                <h3 className="font-bold text-gray-900 group-hover:text-red-600 transition-colors mb-1 text-sm">
                  {label}
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
                <span className="text-xs font-semibold text-red-600 mt-2 inline-block group-hover:underline">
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
