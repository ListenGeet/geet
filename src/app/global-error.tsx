'use client';
import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

/** Last-resort boundary: replaces the whole document, so it cannot rely on the app's providers or CSS. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error('[global-error]', error.digest ?? '', error);
  }, [error]);
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#0C0910',
          color: '#F2EDE6',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
          padding: 24,
        }}
      >
        <div>
          <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>Geet hit a problem</h1>
          <p style={{ color: '#9D93A8', margin: '0 0 20px' }}>
            Something broke on our side. Please try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              background: '#E8B04A',
              color: '#0C0910',
              border: 0,
              borderRadius: 999,
              padding: '12px 28px',
              fontWeight: 700,
              fontSize: 16,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
