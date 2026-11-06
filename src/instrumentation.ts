import * as Sentry from '@sentry/nextjs';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') await import('./sentry.server.config');
  if (process.env.NEXT_RUNTIME === 'edge') await import('./sentry.edge.config');

  // Fail fast at server boot in production when the environment is incomplete.
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return; // the build is checked by scripts/validate-env.ts
  const { validateEnv } = await import('./server/env');
  validateEnv();
}

/** Reports unhandled errors thrown in route handlers, server components and middleware. */
export const onRequestError = Sentry.captureRequestError;
