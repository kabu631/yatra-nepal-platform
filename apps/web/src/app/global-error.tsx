'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-md">
          <p className="text-7xl mb-2">💥</p>
          <h1 className="text-2xl font-bold text-gray-900">Critical error</h1>
          <p className="mt-2 text-gray-500 text-sm">
            A fatal error occurred. Please refresh the page.
          </p>
          {error.digest && (
            <p className="mt-1 text-xs text-gray-400 font-mono">ref: {error.digest}</p>
          )}
          <button
            onClick={reset}
            className="mt-8 bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-none transition-colors text-sm"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
