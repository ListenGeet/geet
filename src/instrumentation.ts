/** Fail fast at server boot in production when the environment is incomplete. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return; // the build is checked by scripts/validate-env.ts
  const { validateEnv } = await import('./server/env');
  validateEnv();
}
