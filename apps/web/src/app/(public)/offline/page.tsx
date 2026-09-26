import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'You are offline',
  robots: { index: false, follow: false },
};

/** Served by the service worker when a page isn't cached and there's no connection. */
export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] items-center bg-sand-50">
      <div className="container-x py-24">
        <p className="eyebrow">No connection</p>
        <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-navy-800 sm:text-5xl">
          Out of signal — <span className="serif-accent text-brand-500">it happens up here.</span>
        </h1>
        <p className="mt-5 max-w-xl text-base text-navy-800/65">
          Pages you&apos;ve already opened still work offline. Reconnect to search trips, check availability or book.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-primary">Try the home page</Link>
          <Link href="/bookings" className="btn btn-outline">My bookings</Link>
        </div>
      </div>
    </div>
  );
}
