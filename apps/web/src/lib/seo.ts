import type { Metadata } from 'next';
import { absoluteUrl, site } from './site';

/** Organization + WebSite graph, rendered once in the root layout. */
export function siteJsonLd() {
  const sameAs = Object.values(site.social).filter(Boolean);
  const { address } = site.contact;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TravelAgency',
        '@id': absoluteUrl('/#organization'),
        name: site.name,
        legalName: site.legalName,
        url: site.url,
        logo: absoluteUrl('/icons/icon-512.png'),
        image: absoluteUrl('/og-default.jpg'),
        description: site.description,
        telephone: site.contact.phone,
        email: site.contact.email,
        priceRange: '$$',
        areaServed: { '@type': 'Country', name: 'Nepal' },
        address: {
          '@type': 'PostalAddress',
          streetAddress: address.street,
          addressLocality: address.city,
          addressRegion: address.region,
          postalCode: address.postalCode,
          addressCountry: address.country,
        },
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        '@type': 'WebSite',
        '@id': absoluteUrl('/#website'),
        url: site.url,
        name: site.name,
        inLanguage: 'en',
        publisher: { '@id': absoluteUrl('/#organization') },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: absoluteUrl('/catalog?q={search_term_string}') },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Per-page metadata with a canonical URL and matching Open Graph/Twitter tags.
 * `image` may be an absolute URL or a path resolved against metadataBase.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  noIndex = false,
  type = 'website',
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width?: number; height?: number };
  imageAlt?: string;
  noIndex?: boolean;
  type?: 'website' | 'article';
}): Metadata {
  const images = image ? [{ ...image, alt: imageAlt ?? title }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      title,
      description,
      siteName: site.name,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Trim text to a meta-description length on a word boundary. */
export function metaDescription(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:–—-]+$/, '')}…`;
}
