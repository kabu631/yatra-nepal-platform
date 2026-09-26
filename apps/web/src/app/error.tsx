'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center bg-sand-50">
      <div className="container-x py-20">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-tight tracking-tight text-navy-800 sm:text-5xl">
          We hit some <span className="serif-accent text-brand-500">rough terrain.</span>
        </h1>
        <p className="mt-5 max-w-xl text-base text-navy-800/65">
          This page couldn&apos;t load just now. Please try again — if it keeps happening, our team would love to hear about it.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-navy-800/45">Reference: {error.digest}</p>
        )}
        <div className="mt-10 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
          <Link href="/" className="btn btn-outline">Go home</Link>
          <Link href="/contact" className="btn text-navy-800/70 hover:text-navy-800">Contact support</Link>
        </div>
      </div>
    </div>
  );
}
