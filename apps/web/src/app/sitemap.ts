import type { MetadataRoute } from 'next';

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://yatranepal.com';
const API  = process.env.NEXT_PUBLIC_API_URL  ?? 'http://localhost:4000';

async function fetchSlugs(): Promise<string[]> {
  try {
    const res = await fetch(`${API}/catalog?limit=500`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data ?? []).map((p: { slug: string }) => p.slug);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await fetchSlugs();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE,            lastModified: new Date(), changeFrequency: 'daily',   priority: 1.0 },
    { url: `${BASE}/catalog`, lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    { url: `${BASE}/about`,   lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/contact`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/blog`,    lastModified: new Date(), changeFrequency: 'daily',   priority: 0.6 },
    { url: `${BASE}/faq`,     lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
  ];

  const packageRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url:             `${BASE}/catalog/${slug}`,
    lastModified:    new Date(),
    changeFrequency: 'weekly',
    priority:        0.8,
  }));

  return [...staticRoutes, ...packageRoutes];
}
