import type { Metadata } from 'next';
import { cmsApi, settingsApi } from '@/lib/api';
import { directionsHref, mapEmbedSrc } from '@/lib/maps';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';
import { site } from '@/lib/site';
import PageHero from '@/components/ui/page-hero';
import ContactForm from './contact-form';

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: 'Contact us',
  description: `Talk to ${site.name}'s Kathmandu team about bookings, custom treks and group trips — by phone, email or message.`,
  path: '/contact',
});

export default async function ContactPage() {
  const [page, map] = await Promise.all([
    cmsApi.getBySlug('contact'),
    // The map is set in Admin → Pages → Contact; the page still works if the API is down.
    settingsApi.contactMap().catch(() => null),
  ]);
  const { contact } = site;
  const mapSrc = map?.enabled ? mapEmbedSrc(map) : null;
  // Directions go to the admin-set location when there is one, otherwise the street address.
  const place = map?.enabled && map.location ? map.location : `${contact.address.street}, ${contact.address.city}, Nepal`;

  const channels = [
    { label: 'Call us', value: contact.phone, href: contact.phoneHref, note: contact.hours },
    { label: 'Email', value: contact.email, href: `mailto:${contact.email}`, note: 'We reply within one working day' },
    ...(contact.whatsapp ? [{ label: 'WhatsApp', value: contact.whatsapp, href: contact.whatsappHref, note: 'Quick questions, fast answers' }] : []),
    {
      label: 'Visit',
      value: `${contact.address.street}, ${contact.address.city}`,
      href: mapSrc ? '#map' : directionsHref(place),
      note: `${contact.address.postalCode}, ${contact.address.countryName}`,
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Talk to a <span className="serif-accent text-brand-400">local</span> expert</>}
        description="Questions about a trip, a custom itinerary or a group booking — our Kathmandu team is here to help."
        image={photos.thamelStreet}
        breadcrumbs={[{ name: 'Contact', href: '/contact' }]}
      />

      <section className="container-x grid gap-12 py-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16 lg:py-20">
        <div>
          <ul className="grid gap-px bg-sand-200 sm:grid-cols-2 lg:grid-cols-1">
            {channels.map((c) => (
              <li key={c.label} className="bg-sand-50 p-6">
                <p className="field-label">{c.label}</p>
                <a href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel={c.href.startsWith('http') ? 'noopener noreferrer' : undefined} className="link-underline text-lg font-extrabold text-navy-800">
                  {c.value}
                </a>
                <p className="mt-1 text-xs text-navy-800/55">{c.note}</p>
              </li>
            ))}
          </ul>
          {page && <div className="cms-content mt-10 text-base" dangerouslySetInnerHTML={{ __html: sanitizeRichText(page.content) }} />}
        </div>
        <div>
          <p className="eyebrow">Send a message</p>
          <h2 className="mb-8 mt-3 text-3xl font-extrabold text-navy-800">How can we help?</h2>
          <ContactForm />
        </div>
      </section>

      {mapSrc && (
        <section id="map" aria-labelledby="map-heading" className="scroll-mt-28 bg-sand-100 py-14 lg:py-20">
          <div className="container-x">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Find us</p>
                <h2 id="map-heading" className="mt-3 text-3xl font-extrabold text-navy-800">Visit our office</h2>
                <p className="mt-2 text-sm text-navy-800/60">
                  {contact.address.street}, {contact.address.city} {contact.address.postalCode} · {contact.hours}
                </p>
              </div>
              <a href={directionsHref(place)} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm shrink-0">
                Get directions
                <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M4 10h12m-5-5l5 5-5 5" />
                </svg>
              </a>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden border border-sand-200 bg-sand-200 shadow-card sm:aspect-[16/7]">
              <iframe
                src={mapSrc}
                title={`Map: ${contact.address.street}, ${contact.address.city}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
