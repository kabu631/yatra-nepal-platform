import type { MetadataRoute } from 'next';
import { absoluteUrl, site } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Private or transactional pages — nothing for search engines here.
        disallow: ['/admin', '/api/', '/bookings', '/wishlist', '/payments', '/login', '/register', '/forgot-password', '/reset-password', '/offline'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
    host: site.url,
  };
}
