import type { Metadata } from 'next';
import Image from 'next/image';
import { photos } from '@/lib/photos';

// Account pages are for people, not search results.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const photo = photos.amaDablamClouds;
  return (
    <div className="grid min-h-[calc(100svh-4rem)] bg-sand-50 lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy-950 text-white lg:block" aria-hidden="true">
        <Image src={photo.src} alt="" fill priority placeholder="blur" sizes="50vw" className="animate-ken-burns object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/40 to-navy-950/20" />
        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
          <p className="eyebrow !text-brand-400">Your journey, your account</p>
          <p className="mt-5 max-w-md text-4xl font-extrabold leading-[1.08] tracking-tight">
            The mountains are <span className="serif-accent text-brand-400">waiting.</span>
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/75">
            {['Manage bookings and payments in one place', 'Save trips to your wishlist', 'Earn loyalty points on every booking'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="h-1.5 w-1.5 bg-brand-500" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex items-center justify-center px-4 py-12 sm:px-8 lg:py-16">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
