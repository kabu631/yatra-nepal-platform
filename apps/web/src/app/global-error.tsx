'use client';

/**
 * Last-resort error screen (the root layout itself failed), so it can't rely on
 * our stylesheet or fonts — styles are inline.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0A1226', color: '#fff', fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif' }}>
        <div style={{ maxWidth: 480, padding: 32 }}>
          <p style={{ color: '#FF5B00', fontSize: 12, fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase' }}>Yatra Nepal</p>
          <h1 style={{ fontSize: 36, lineHeight: 1.1, margin: '16px 0' }}>Something went wrong.</h1>
          <p style={{ color: 'rgba(255,255,255,0.7)', lineHeight: 1.6 }}>Please reload the page. If the problem continues, contact our support team.</p>
          {error.digest && <p style={{ color: 'rgba(255,255,255,0.45)', fontFamily: 'monospace', fontSize: 12 }}>Reference: {error.digest}</p>}
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 24, background: '#FF5B00', color: '#fff', border: 0, padding: '14px 24px', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: 12, cursor: 'pointer' }}
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
