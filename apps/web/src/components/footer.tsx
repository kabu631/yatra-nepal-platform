import Link from 'next/link';
import Logo from './brand/logo';
import NewsletterForm from './newsletter-form';
import { site } from '@/lib/site';
import { CATEGORIES, EXPERIENCE_CATEGORIES } from '@/lib/categories';
import CookieSettingsButton from './cookie-settings-button';
import { PAYMENT_LOGOS, PaymentLogo, type PaymentBrand } from './payment-logos';

const COLUMNS = [
  {
    title: 'Experiences',
    links: EXPERIENCE_CATEGORIES.map((key) => ({ href: `/catalog?category=${key}`, label: CATEGORIES[key].plural })),
  },
  {
    title: 'Travel',
    links: [
      { href: '/flights', label: 'Domestic & international flights' },
      { href: '/hotels', label: 'Hotels & lodges' },
      { href: '/buses', label: 'Tourist buses' },
      { href: '/gallery', label: 'Photo gallery' },
      { href: '/blog', label: 'Travel journal' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: '/about', label: 'About us' },
      { href: '/contact', label: 'Contact' },
      { href: '/faq', label: 'FAQ' },
      { href: '/bookings', label: 'Manage bookings' },
      { href: '/loyalty', label: 'Loyalty rewards' },
    ],
  },
];

const CONTACT_ICONS = {
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2',
  mail: 'M4 6h16v12H4V6zm0 0l8 7 8-7',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
};

const LEGAL = [
  { href: '/terms', label: 'Terms' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/refund-policy', label: 'Cancellations & refunds' },
  { href: '/cookie-policy', label: 'Cookies' },
];

const SOCIAL_ICONS: Record<string, string> = {
  facebook: 'M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z',
  instagram: 'M7 3h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7a4 4 0 014-4zm5 5a4 4 0 100 8 4 4 0 000-8zm5.5-2a1 1 0 100 2 1 1 0 000-2z',
  youtube: 'M22 8.2a3 3 0 00-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 002 8.2 31 31 0 001.6 12a31 31 0 00.4 3.8 3 3 0 002.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 002.1-2.1c.3-1.2.4-2.5.4-3.8s-.1-2.6-.4-3.8zM10 15V9l5.2 3z',
  tiktok: 'M16.5 3c.3 2.3 1.7 3.8 4 4v3.2a7.4 7.4 0 01-4-1.2v6.2a6 6 0 11-6-6c.3 0 .7 0 1 .1v3.3a2.8 2.8 0 102 2.6V3z',
};

export default function Footer() {
  const socials = Object.entries(site.social).filter(([, url]) => url);

  return (
    <footer className="relative mt-auto overflow-hidden bg-navy-950 text-white">
      {/* Giant wordmark watermark */}
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-heading text-[16vw] font-extrabold leading-none tracking-tighter text-white/[0.025]">
        YATRA NEPAL
      </div>

      {/* Brand edge: a clean finish against whatever ends the page, even a dark photo. */}
      <div aria-hidden="true" className="relative h-px bg-brand-500/70" />

      {/* Newsletter — a lighter band, so the footer reads in two distinct layers. */}
      <div className="relative border-b border-brand-500/70 bg-navy-900">
        <div className="container-x grid gap-10 py-16 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="eyebrow">The dispatch</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">
              Fresh trails, festival dates &amp; <span className="serif-accent text-brand-400">member-only</span> departures.
            </h2>
          </div>
          <NewsletterForm />
        </div>
      </div>

      <div className="container-x relative py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-6 text-sm leading-relaxed text-white/60">{site.description}</p>

            <ul className="mt-8 space-y-3.5 text-sm">
              {[
                { label: 'Call', icon: CONTACT_ICONS.phone, text: site.contact.phone, href: site.contact.phoneHref },
                { label: 'Email', icon: CONTACT_ICONS.mail, text: site.contact.email, href: `mailto:${site.contact.email}` },
                {
                  label: 'Visit',
                  icon: CONTACT_ICONS.pin,
                  text: `${site.contact.address.street}, ${site.contact.address.city} ${site.contact.address.postalCode}, ${site.contact.address.countryName}`,
                  href: '/contact#map',
                },
              ].map((row) => (
                <li key={row.label} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/15 text-brand-400" aria-hidden="true">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                      <path d={row.icon} />
                    </svg>
                  </span>
                  <a href={row.href} className={`link-underline ${row.label === 'Visit' ? 'text-white/70 hover:text-white' : 'font-semibold text-white'}`}>
                    <span className="sr-only">{row.label}: </span>
                    {row.text}
                  </a>
                </li>
              ))}
            </ul>

            {socials.length > 0 && (
              <div className="mt-8 flex gap-2">
                {socials.map(([name, url]) => (
                  <a
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={name}
                    className="flex h-10 w-10 items-center justify-center border border-white/15 text-white/70 transition-colors hover:border-brand-500 hover:bg-brand-500 hover:text-white"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                      <path d={SOCIAL_ICONS[name]} />
                    </svg>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-400">{col.title}</h3>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-sm text-white/70 transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-brand-500/70 pt-8">
          <span className="mr-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">We accept</span>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-3" aria-label="Payment methods">
            {site.paymentMethods
              .filter((method): method is PaymentBrand => method in PAYMENT_LOGOS)
              .map((method) => (
                <li key={method}>
                  <PaymentLogo brand={method} />
                </li>
              ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-4 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {site.legalName}. All rights reserved.
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-white">
                {link.label}
              </Link>
            ))}
            <CookieSettingsButton className="hover:text-white" />
          </nav>
        </div>
      </div>
    </footer>
  );
}
