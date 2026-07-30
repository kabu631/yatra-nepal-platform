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
      <section className="bg-white border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-[#FFF4EE] text-[#FF5B00] text-xs font-extrabold uppercase tracking-wider mb-2 border border-[#FF5B00]/20">
              Why Travel With Us
            </div>
            <h2 className="text-2xl sm:text-4xl font-heading font-bold text-[#19284D] tracking-tight">
              The Gold Standard in Nepal Travel
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Your safety, peace of mind, and authentic Himalayan experiences are at the heart of everything we do.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                svgPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
                title:   '100% Verified Local Operators',
                body:    'Every guide, agency, and hotel partner undergoes rigorous background checks and licensing verification before listing.',
              },
              {
                svgPath: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z',
                title:   'Bank-Grade Payment Security',
                body:    'Pay seamlessly using local Nepali gateways (eSewa, Khalti, ConnectIPS) or international cards processed securely via Stripe.',
              },
              {
                svgPath: 'M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V6a2 2 0 10-2 2h2zm0 13C10.832 19.477 9.246 18 7.5 18S4.168 19.477 3 21m9 0c1.168-1.523 2.754-3 4.5-3s3.332 1.477 4.5 3m-9-3v-5m0 5V8',
                title:   'Loyalty Rewards & Protection',
                body:    'Earn redeemable points on every trek and flight booking with guaranteed departure protections and 24/7 customer support.',
              },
            ].map(({ svgPath, title, body }) => (
              <div key={title} className="bg-slate-50/60 border border-slate-200 rounded-none p-8 theme-card-shadow theme-card-hover flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-none bg-[#FF5B00] text-white flex items-center justify-center mb-5 shadow-md shadow-[#FF5B00]/20">
                  <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={svgPath} />
                  </svg>
                </div>
                <h3 className="font-heading font-bold text-[#19284D] text-xl mb-2">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
