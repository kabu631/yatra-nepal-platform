import type { MetadataRoute } from 'next';
import { catalogApi, type ProductCard } from '@/lib/api';
import { EXPERIENCE_CATEGORIES } from '@/lib/categories';
import { journalEntries } from '@/lib/journal';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 3600;

/** Every active product, paging through the catalog API. */
async function allProducts(): Promise<ProductCard[]> {
  const products: ProductCard[] = [];
  for (let page = 1; page <= 50; page++) {
    const res = await catalogApi.list({ page, limit: 100 }).catch(() => null);
    if (!res) break;
    products.push(...res.data);
    if (page >= res.meta.totalPages) break;
  }
  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, journal] = await Promise.all([allProducts(), journalEntries()]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/catalog'), changeFrequency: 'daily', priority: 0.9 },
    ...EXPERIENCE_CATEGORIES.map((c) => ({ url: absoluteUrl(`/catalog?category=${c}`), changeFrequency: 'daily' as const, priority: 0.8 })),
    { url: absoluteUrl('/flights'), changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/hotels'), changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/buses'), changeFrequency: 'weekly', priority: 0.7 },
    { url: absoluteUrl('/blog'), changeFrequency: 'weekly', priority: 0.6 },
    { url: absoluteUrl('/gallery'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/contact'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/faq'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/loyalty'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/terms'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/refund-policy'), changeFrequency: 'yearly', priority: 0.2 },
    { url: absoluteUrl('/cookie-policy'), changeFrequency: 'yearly', priority: 0.2 },
  ];

  return [
    ...staticPages,
    ...products.map((p) => ({
      url: absoluteUrl(`/catalog/${p.slug}`),
      ...(p.updatedAt ? { lastModified: new Date(p.updatedAt) } : {}),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...journal.map((e) => ({
      url: absoluteUrl(`/blog/${e.slug}`),
      lastModified: new Date(e.date),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
