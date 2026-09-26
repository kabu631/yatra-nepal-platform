import type { Metadata, Viewport } from 'next';
import { Montserrat, Playfair_Display } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import PwaInstaller from '@/components/pwa-installer';
import JsonLd from '@/components/json-ld';
import { site } from '@/lib/site';
import { siteJsonLd } from '@/lib/seo';

// Variable fonts, self-hosted by next/font at build time (no request to Google).
const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  style: ['italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#19284D',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

const defaultTitle = `${site.name} — Treks, Tours & Himalayan Adventures`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: defaultTitle,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  manifest: '/manifest.webmanifest',
  category: 'travel',
  formatDetection: { telephone: false, address: false, email: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: site.name,
  },
  openGraph: {
    type: 'website',
    siteName: site.name,
    locale: 'en_US',
    title: defaultTitle,
    description: site.description,
    images: [{ url: '/og-default.jpg', width: 1200, height: 630, alt: `${site.name} — Himalayan travel` }],
  },
  twitter: {
    card: 'summary_large_image',
    title: defaultTitle,
    description: site.description,
    images: ['/og-default.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

/**
 * Runs before first paint: flags JS for scroll reveals and applies the visitor's
 * pricing choice to <html>, so static HTML shows the right currency immediately.
 */
const bootScript = `(function(){try{var d=document.documentElement;var m=document.cookie.match(/(?:^|; )yatra_visitor_type=([^;]*)/);var v=m&&decodeURIComponent(m[1]);d.dataset.visitor=v==='nepali'||v==='international'?v:'unset';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${playfair.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-sand-50 font-sans text-navy-800 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-brand-500 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        <JsonLd data={siteJsonLd()} />
        <AuthProvider>
          {children}
          <PwaInstaller />
        </AuthProvider>
      </body>
    </html>
  );
}
