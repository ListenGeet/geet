'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { Empty } from '@/components/ui';

/** Route-level crash screen. Keeps the shell (sidebar, player) alive and lets the person retry. */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error('[route-error]', error.digest ?? '', error);
  }, [error]);
  return (
    <Empty
      illustration="/illustrations/error.svg"
      title="Something went wrong"
      hint="That page hit a problem on our side. Try again, or head back home."
      action={
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Try again
          </button>
          <Link href="/" className="btn btn-ghost">
            Go home
          </Link>
        </div>
      }
    />
  );
}
