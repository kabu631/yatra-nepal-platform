import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { photos } from '@/lib/photos';
import { BrandMark } from '@/components/brand/logo';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  const photo = photos.seaOfClouds;
  return (
    <main id="main" className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-navy-950 text-white">
      <Image src={photo.src} alt="" fill priority placeholder="blur" sizes="100vw" className="-z-10 animate-ken-burns object-cover opacity-70" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-950/95 via-navy-950/70 to-navy-950/20" aria-hidden="true" />

      <div className="container-x py-8">
        <Link href="/" className="inline-flex items-center gap-3" aria-label="Yatra Nepal home">
          <BrandMark className="h-9 w-9" />
          <span className="text-xl font-extrabold">Yatra<span className="text-brand-500">Nepal</span></span>
        </Link>
      </div>

      <div className="container-x flex flex-1 flex-col justify-center pb-24">
        <p className="eyebrow !text-brand-400">Error 404</p>
        <h1 className="mt-5 max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
          Lost in the <span className="serif-accent text-brand-400">clouds?</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-white/75">
          This trail doesn&apos;t go anywhere — the page may have moved, or the trip is no longer listed.
        </p>

        <form action="/catalog" method="GET" role="search" className="mt-10 flex max-w-xl bg-white p-1.5">
          <label htmlFor="nf-q" className="sr-only">Search trips</label>
          <input id="nf-q" name="q" maxLength={100} placeholder="Search Everest, Pokhara, rafting…" className="min-w-0 flex-1 px-4 text-sm font-semibold text-navy-800 placeholder:text-navy-800/40 focus:outline-none" />
          <button type="submit" className="btn btn-primary !px-5 !py-3">Search</button>
        </form>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="btn btn-ghost-light">Back to home</Link>
          <Link href="/catalog" className="btn btn-ghost-light">All experiences</Link>
          <Link href="/contact" className="btn btn-ghost-light">Contact us</Link>
        </div>
      </div>
    </main>
  );
}
