import Link from 'next/link';
import type { ReactNode } from 'react';
import type { StaticImageData } from 'next/image';
import { site } from '@/lib/site';
import PageHero from './ui/page-hero';

const LEGAL_LINKS = [
  { href: '/terms', label: 'Terms & conditions' },
  { href: '/privacy', label: 'Privacy policy' },
  { href: '/refund-policy', label: 'Cancellations & refunds' },
  { href: '/cookie-policy', label: 'Cookie policy' },
];

const HELP_LINKS = [
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact us' },
  { href: '/about', label: 'About us' },
];

interface Props {
  eyebrow: string;
  title: ReactNode;
  path: string;
  image: { src: StaticImageData; alt: string };
  updated?: string;
  children: ReactNode;
  nav?: 'legal' | 'help';
}

/** Reading layout for policy and help pages: slim photo hero, sidebar, comfortable prose. */
export default function ContentPage({ eyebrow, title, path, image, updated, children, nav = 'legal' }: Props) {
  const links = nav === 'legal' ? LEGAL_LINKS : HELP_LINKS;
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} image={image} breadcrumbs={[{ name: typeof title === 'string' ? title : eyebrow, href: path }]} />
      <div className="container-x grid gap-12 py-12 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <aside className="space-y-8 lg:sticky lg:top-28 lg:self-start">
          <nav aria-label={nav === 'legal' ? 'Policies' : 'Help'}>
            <p className="field-label">{nav === 'legal' ? 'Policies' : 'Help'}</p>
            <ul className="mt-2 space-y-1">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={l.href === path ? 'page' : undefined}
                    className={`block border-l-2 px-3 py-2 text-sm font-semibold transition-colors ${
                      l.href === path ? 'border-brand-500 text-navy-800' : 'border-transparent text-navy-800/60 hover:border-sand-300 hover:text-navy-800'
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="bg-navy-800 p-5 text-white">
            <p className="text-sm font-extrabold">Questions?</p>
            <p className="mt-1 text-xs text-white/60">{site.contact.hours}</p>
            <a href={site.contact.phoneHref} className="mt-3 block text-sm font-extrabold text-brand-400 hover:text-white">{site.contact.phone}</a>
            <a href={`mailto:${site.contact.email}`} className="mt-1 block text-xs font-semibold text-white/75 hover:text-white">{site.contact.email}</a>
          </div>
        </aside>
        <div className="min-w-0 max-w-3xl">
          {updated && (
            <p className="mb-8 text-xs font-bold uppercase tracking-[0.16em] text-navy-800/45">
              Last updated {new Date(updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </p>
          )}
          {children}
        </div>
      </div>
    </>
  );
}
