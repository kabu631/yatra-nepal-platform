import type { Metadata } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

const montserrat = Montserrat({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
});

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://yatranepal.com';

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default:  'Yatra Nepal — Explore & Book Luxury Nepal Tours',
    template: '%s | Yatra Nepal',
  },
  description:
    'Discover and book premium tours, treks, flights, hotels, and expeditions in Nepal with 100% verified local operators.',
  openGraph: {
    type:        'website',
    siteName:    'Yatra Nepal',
    title:       'Yatra Nepal',
    description: 'Discover and book premium tours, treks, flights, hotels, and expeditions in Nepal with 100% verified local operators.',
    images:      [{ url: '/og-default.jpg', width: 1200, height: 630, alt: 'Yatra Nepal' }],
  },
  twitter: {
    card:        'summary_large_image',
    title:       'Yatra Nepal',
    description: 'Discover and book premium tours, treks, flights, hotels, and expeditions in Nepal with 100% verified local operators.',
    images:      ['/og-default.jpg'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body className="min-h-screen bg-[#F5F7FA] text-[#19284D] flex flex-col font-sans antialiased selection:bg-[#FF5B00] selection:text-white">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
