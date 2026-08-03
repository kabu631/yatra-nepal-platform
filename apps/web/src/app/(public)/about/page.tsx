import type { Metadata } from 'next';
import Link from 'next/link';
import { cmsApi } from '@/lib/api';
import CmsPageContent from '@/components/cms-page';
import CompanySidebar from '@/components/company-sidebar';

export const metadata: Metadata = { title: 'About Us — Yatra Nepal' };

export default async function AboutPage() {
  const page = await cmsApi.getBySlug('about').catch(() => null);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col lg:flex-row gap-10">

        <CompanySidebar activePath="/about" />

        <div className="flex-1 min-w-0">
          <div className="mb-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#FF5B00] bg-[#FFF4EE] px-3 py-1 rounded-none">
              Our Story
            </span>
            <h1 className="text-4xl font-extrabold text-gray-900 mt-4 mb-2">
              {page?.title ?? 'About Us'}
            </h1>
            <p className="text-gray-500 text-sm">Learn who we are, what we stand for, and why Nepal.</p>
          </div>

          {page ? (
            <CmsPageContent page={page} />
          ) : (
            <div className="space-y-6 text-gray-600 leading-relaxed">
              <p>
                Yatra Nepal was founded by a team of passionate mountain guides, travel planners, and
                tech enthusiasts who grew tired of seeing Nepal's extraordinary experiences remain
                inaccessible to the world — and vice versa.
              </p>
              <p>
                We built a platform that connects travellers directly with verified local suppliers:
                trekking agencies, expedition operators, boutique hotels, cultural tour guides, and
                transport providers who have spent decades perfecting their craft in the hills, forests,
                and ancient cities of Nepal.
              </p>
              <h2 className="text-xl font-bold text-gray-900 pt-2">Our Mission</h2>
              <p>
                To make authentic Nepali travel experiences discoverable, bookable, and trustworthy —
                for everyone from the first-time Kathmandu visitor to the seasoned Everest expeditioner.
              </p>
              <h2 className="text-xl font-bold text-gray-900 pt-2">Why Nepal?</h2>
              <p>
                Nepal contains eight of the world's ten highest mountains, two UNESCO World Heritage
                Cities, subtropical jungles with Bengal tigers and one-horned rhinoceros, ancient
                Buddhist monasteries, and a culture that has been welcoming strangers for thousands of
                years. There is nowhere quite like it on earth.
              </p>
              <h2 className="text-xl font-bold text-gray-900 pt-2">Our Promise</h2>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li>Every supplier is manually vetted before listing.</li>
                <li>Prices are transparent — no hidden booking fees.</li>
                <li>24/7 support from our Nepal-based team.</li>
                <li>A portion of every booking supports local conservation and community projects.</li>
              </ul>
            </div>
          )}

          <div className="mt-12 bg-[#19284D] text-white rounded-none p-8">
            <h2 className="text-2xl font-bold mb-2">Ready to Explore Nepal?</h2>
            <p className="text-gray-400 mb-5 text-sm">
              Browse hundreds of tours, treks, and experiences handpicked by our team.
            </p>
            <Link
              href="/catalog"
              className="bg-[#FF5B00] hover:bg-[#e05000] text-white font-bold px-7 py-3 rounded-none transition-colors inline-block text-sm"
            >
              Explore Now
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
