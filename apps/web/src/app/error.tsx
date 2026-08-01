'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <p className="text-7xl mb-2">⚠️</p>
        <h1 className="text-2xl font-bold text-gray-900">Something went wrong</h1>
        <p className="mt-2 text-gray-500 text-sm">
          An unexpected error occurred. Please try going back or refreshing the page.
        </p>
        {error.digest && (
          <p className="mt-1 text-xs text-gray-400 font-mono">ref: {error.digest}</p>
        )}
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => router.back()}
            className="bg-gray-700 hover:bg-gray-800 text-white font-semibold px-6 py-2.5 rounded-none transition-colors text-sm"
          >
            ← Go back
          </button>
          <button
            onClick={reset}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-none transition-colors text-sm"
          >
            Try again
          </button>
          <Link
            href="/"
            className="border border-gray-300 hover:border-gray-400 text-gray-700 font-semibold px-6 py-2.5 rounded-none transition-colors text-sm"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
