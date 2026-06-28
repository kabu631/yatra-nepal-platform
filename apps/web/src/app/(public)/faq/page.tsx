import type { Metadata } from 'next';
import { cmsApi } from '@/lib/api';
import CmsPageContent from '@/components/cms-page';
import CompanySidebar from '@/components/company-sidebar';

export const metadata: Metadata = { title: 'FAQ — Yatra Nepal' };

export default async function FaqPage() {
  const page = await cmsApi.getBySlug('faq').catch(() => null);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col lg:flex-row gap-10">

        <CompanySidebar activePath="/faq" />

        <div className="flex-1 min-w-0">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">
              {page?.title ?? 'Frequently Asked Questions'}
            </h1>
            <p className="text-gray-500 text-sm">Everything you need to know before you book.</p>
          </div>
          {page ? (
            <CmsPageContent page={page} />
          ) : (
            <div className="space-y-6">
              {[
                { q: 'Do I need a visa to visit Nepal?', a: 'Most nationalities can obtain a visa on arrival at Tribhuvan International Airport in Kathmandu. Fees are USD 30 for 15 days, USD 50 for 30 days, and USD 125 for 90 days.' },
                { q: 'What is the best time to trek in Nepal?', a: 'October–November (post-monsoon) and March–April (pre-monsoon) offer the clearest skies and most stable weather for trekking. December–February is cold but quiet. Avoid June–August (monsoon).' },
                { q: 'Do I need travel insurance?', a: 'Yes — travel insurance that covers high-altitude trekking and helicopter evacuation is strongly recommended for any trek above 3,000m.' },
                { q: 'How do I pay for my booking?', a: 'We accept eSewa, Khalti, and international cards. A 20% deposit secures your booking; the remainder is due 30 days before departure.' },
                { q: 'Can I cancel my booking?', a: 'Yes. Cancellations made 30+ days before departure receive a full refund. 15–29 days: 50% refund. Under 15 days: no refund. See our Refund Policy for full details.' },
                { q: 'Are your guides certified?', a: 'All our trekking guides hold a Trekking Guide License issued by the Nepal Tourism Board, and high-altitude guides have IFMGA or UIAGM certification.' },
              ].map(({ q, a }) => (
                <div key={q} className="border-b border-gray-100 pb-5">
                  <h3 className="font-semibold text-gray-900 mb-1">{q}</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
