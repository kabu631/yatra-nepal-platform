import type { Metadata } from 'next';
import Link from 'next/link';
import { cmsApi } from '@/lib/api';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';
import JsonLd from '@/components/json-ld';
import ContentPage from '@/components/content-page';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'Frequently asked questions',
  description: 'Visas, permits, the best trekking seasons, payments and cancellations — answers to the questions travellers ask us most.',
  path: '/faq',
});

// Used until an FAQ page is published in Admin → Pages.
const DEFAULT_FAQS = [
  { q: 'Do I need a visa to visit Nepal?', a: '<p>Most nationalities can get a visa on arrival at Tribhuvan International Airport in Kathmandu, or apply online before travelling. Check the Department of Immigration for current fees and rules.</p>' },
  { q: 'When is the best time to trek?', a: '<p>October–November and March–April bring the clearest skies and most stable weather. Winter is cold but quiet; the June–August monsoon brings rain and cloud to most trails.</p>' },
  { q: 'Do I need travel insurance?', a: '<p>Yes — for any trek above 3,000 m we strongly recommend insurance that covers high-altitude trekking and helicopter evacuation.</p>' },
  { q: 'How do I pay?', a: '<p>Pay online with eSewa, Khalti, ConnectIPS or an international card. Every payment is verified with the gateway before your booking is confirmed.</p>' },
  { q: 'Why are prices different for foreign visitors?', a: '<p>The Government of Nepal sets separate rates for Nepali nationals and foreign visitors for many permits and parks. We show the price that applies to you — visitor prices are in USD and include permits.</p>' },
];

/** Split CMS HTML into question/answer pairs at each heading. */
function parseFaq(html: string): Array<{ q: string; a: string }> {
  return html
    .split(/<h[23][^>]*>/i)
    .slice(1)
    .map((part) => {
      const [question, ...rest] = part.split(/<\/h[23]>/i);
      return { q: question.replace(/<[^>]+>/g, '').trim(), a: rest.join('').trim() };
    })
    .filter((item) => item.q && item.a);
}

const stripTags = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export default async function FaqPage() {
  const page = await cmsApi.getBySlug('faq');
  const parsed = page ? parseFaq(sanitizeRichText(page.content)) : [];
  const faqs = parsed.length ? parsed : page ? [] : DEFAULT_FAQS;

  return (
    <ContentPage eyebrow="Help centre" title="Frequently asked questions" path="/faq" image={photos.machapuchareFlags} nav="help" updated={page?.updatedAt}>
      {faqs.length > 0 ? (
        <>
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })),
            }}
          />
          <div className="divide-y divide-sand-200 border-y border-sand-200">
            {faqs.map((f, i) => (
              <details key={f.q} className="group" open={i === 0}>
                <summary className="flex items-start justify-between gap-6 py-5 text-left">
                  <span className="text-lg font-extrabold text-navy-800 group-hover:text-brand-600">{f.q}</span>
                  <span className="mt-1 text-xl leading-none text-brand-500 transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <div className="cms-content pb-6 !text-base" dangerouslySetInnerHTML={{ __html: f.a }} />
              </details>
            ))}
          </div>
        </>
      ) : (
        page && <div className="cms-content" dangerouslySetInnerHTML={{ __html: sanitizeRichText(page.content) }} />
      )}

      <div className="mt-12 flex flex-col gap-4 bg-sand-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-bold text-navy-800">Still have a question?</p>
        <Link href="/contact" className="btn btn-dark">Ask our team</Link>
      </div>
    </ContentPage>
  );
}
