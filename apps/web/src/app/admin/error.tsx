'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('[admin]', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center border border-sand-200 bg-white px-6 py-20 text-center shadow-card">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-2xl font-extrabold text-navy-800">This screen didn’t load</h1>
      <p className="mt-2 max-w-md text-sm text-navy-800/55">
        It may be a brief connection problem. Try again — if it keeps happening, check that the API is running.
      </p>
      <div className="mt-7 flex gap-3">
        <button type="button" onClick={reset} className="btn btn-primary btn-sm">
          Try again
        </button>
        <Link href="/admin" className="btn btn-light btn-sm">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
