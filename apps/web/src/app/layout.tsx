import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://yatranepal.com';

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: {
    default:  'Yatra Nepal',
    template: '%s | Yatra Nepal',
  },
  description:
    'Discover and book the best tours, treks, and expeditions in Nepal with verified local suppliers.',
  openGraph: {
    type:        'website',
    siteName:    'Yatra Nepal',
    title:       'Yatra Nepal',
    description: 'Discover and book the best tours, treks, and expeditions in Nepal with verified local suppliers.',
    images:      [{ url: '/og-default.jpg', width: 1200, height: 630, alt: 'Yatra Nepal' }],
  },
  twitter: {
    card:        'summary_large_image',
    title:       'Yatra Nepal',
    description: 'Discover and book the best tours, treks, and expeditions in Nepal with verified local suppliers.',
    images:      ['/og-default.jpg'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 flex flex-col antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
