import { catalogApi } from '@/lib/api';
import HeroSection from '@/components/hero-section';
import HomeHotelDestinations from '@/components/home-hotel-destinations';
import HomeFeaturedPackages from '@/components/home-featured-packages';
import HomeTrendingDestinations from '@/components/home-trending-destinations';
import HomeThingsToDo from '@/components/home-things-to-do';

interface Props {
  searchParams: Promise<{ service?: string }>;
}

export default async function Home({ searchParams }: Props) {
  const sp = await searchParams;
  const serviceTab = sp.service === 'flights' ? 'flights' : sp.service === 'hotels' ? 'hotels' : undefined;

  // Fetch featured packages server-side — show up to 4, prefer TOUR_PACKAGE, fill with anything
  const { data: tourPackages } = await catalogApi.list({ category: 'TOUR_PACKAGE', limit: 4 })
    .catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 4, totalPages: 0 } }));

  // If fewer than 4 tour packages, fill with other types
  let featuredPackages = tourPackages;
  if (featuredPackages.length < 4) {
    const { data: more } = await catalogApi.list({ limit: 8 })
      .catch(() => ({ data: [], meta: { total: 0, page: 1, limit: 8, totalPages: 0 } }));
    const seen = new Set(featuredPackages.map((p) => p.id));
    const extras = more.filter((p) => !seen.has(p.id));
    featuredPackages = [...featuredPackages, ...extras].slice(0, 4);
  }

  return (
    <>
      {/* ── Hero ── */}
      <HeroSection initialTab={serviceTab} />

      {/* ── Section 1: Browse Top Hotels in Top Locations ── */}
      <HomeHotelDestinations />

      {/* ── Divider ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="border-t border-gray-100" />
      </div>

      {/* ── Section 2: Quick & Easy Tour Packages ── */}
      <HomeFeaturedPackages packages={featuredPackages} />

      {/* ── Section 3: Trending Destinations ── */}
      <HomeTrendingDestinations />

      {/* ── Section 4: Things to Do in Nepal ── */}
      <HomeThingsToDo />

      {/* ── Trust signals ── */}
      <section className="bg-gray-50 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-3 gap-10">
          {[
            {
              icon:  '✅',
              title: 'Verified Suppliers',
              body:  'Every tour operator is vetted before listing. You book with confidence.',
            },
            {
              icon:  '🔒',
              title: 'Secure Payments',
              body:  'Pay via eSewa, Khalti, ConnectIPS, or international cards through Stripe.',
            },
            {
              icon:  '⭐',
              title: 'Loyalty Rewards',
              body:  'Earn points on every booking and redeem them for future discounts.',
            },
          ].map(({ icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="text-3xl shrink-0">{icon}</span>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
