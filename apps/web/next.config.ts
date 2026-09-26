import type { NextConfig } from 'next';
import path from 'path';
import { IMAGE_HOSTS } from './src/lib/image-hosts';

const isDev = process.env.NODE_ENV !== 'production';
// HTTPS-only headers are sent when the public site URL is https (i.e. a real deployment),
// so a production build can still be tried out over plain http on localhost.
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL || '').startsWith('https://');
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').origin;
// Google Analytics (consent-gated, see components/analytics.tsx) — only allowed when configured.
const gaScript = process.env.NEXT_PUBLIC_GA_ID ? ' https://www.googletagmanager.com' : '';
const gaConnect = process.env.NEXT_PUBLIC_GA_ID
  ? ' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com'
  : '';

// Next.js inlines small bootstrap scripts, so script-src needs 'unsafe-inline'
// (nonces would force every page to render dynamically). 'unsafe-eval' is only
// needed by the dev server's hot reloader.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}${gaScript}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https: ${apiOrigin}`,
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin}${gaConnect}${isDev ? ' ws: wss:' : ''}`,
  // Google Maps on the contact page (location set in Admin → Pages → Contact).
  'frame-src https://www.google.com https://maps.google.com',
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  // Payment gateways (eSewa, ConnectIPS) receive a form POST.
  `form-action 'self' https: ${apiOrigin}`,
  "frame-ancestors 'none'",
  ...(isHttps && !isDev ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Add "; preload" only once every subdomain is HTTPS and you mean to join the browser preload list.
  ...(isHttps && !isDev ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
];

const nextConfig: NextConfig = {
  // Self-contained server bundle for Docker / any Node host (see DEPLOYMENT.md).
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  // Lets a production build run alongside `next dev` (NEXT_DIST_DIR=.next-prod).
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Opening the dev site at http://127.0.0.1:3000 instead of localhost is fine.
  allowedDevOrigins: ['127.0.0.1'],
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ['@yatra/shared'],

  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1280, 1600, 1920, 2400],
    imageSizes: [96, 128, 256, 384],
    qualities: [75, 80],
    // Every source URL is immutable: photos are content-hashed, uploads are UUID-named
    // and admin hero images carry a ?v= version, so optimized results can be kept long.
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: IMAGE_HOSTS.map(({ protocol, hostname, port }) => ({ protocol, hostname, port, pathname: '/**' })),
    localPatterns: [
      { pathname: '/hero/**' },            // hero images carry a ?v=<mtime> version
      { pathname: '/**', search: '' },     // everything else: no query strings
    ],
  },

  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // Service worker must always be revalidated so updates roll out promptly.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/icons/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        source: '/og-default.jpg',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        source: '/hero/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
    ];
  },
};

export default nextConfig;
