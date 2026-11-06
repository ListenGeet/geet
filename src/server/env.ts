import { z } from 'zod';

const required = z.string().trim().min(1, 'is required');
const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

/** One schema for every environment variable the server reads. Optional ones have a code default or degrade gracefully. */
const base = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: required,
  CLERK_SECRET_KEY: required,
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: required,
  SUPABASE_SERVICE_ROLE_KEY: required,
  CRON_SECRET: z.string().trim().min(16, 'must be at least 16 characters'),
  ADMIN_EMAILS: required,
  STORAGE_PROVIDER: z.enum(['supabase', 'b2']).default('supabase'),
  STORAGE_BUCKET: optional,
  B2_KEY_ID: optional,
  B2_APPLICATION_KEY: optional,
  B2_BUCKET: optional,
  B2_ENDPOINT: optional,
  // The assistant answers 503 when unconfigured, so these stay optional.
  AI_BASE_URL: optional,
  AI_API_KEY: optional,
  AI_MODEL: optional,
  AI_MODEL_FALLBACK: optional,
  // Mobile sign-in (only when the Android app is live).
  SUPABASE_JWT_SECRET: optional,
  FIREBASE_PROJECT_ID: optional,
  CDN_ORIGIN: optional, // e.g. https://cdn.listengeet.com (added to the CSP media origins)
  CSP_ENFORCE: optional, // "1" switches the CSP from Report-Only to enforcing
  GRIEVANCE_OFFICER_NAME: optional, // shown on /copyright (IT Rules 2021)
  GRIEVANCE_OFFICER_ADDRESS: optional,
  NEXT_PUBLIC_SENTRY_DSN: optional, // errors are not reported when empty
  APP_ENV: optional, // "staging" on the staging deploy; labels Sentry events and hides the site from search engines
  LYRICS_LRCLIB: optional,
  FFMPEG_PATH: optional,
});

const schema = base.superRefine((e, ctx) => {
  if (e.STORAGE_PROVIDER !== 'b2') return;
  for (const k of ['B2_KEY_ID', 'B2_APPLICATION_KEY', 'B2_BUCKET', 'B2_ENDPOINT'] as const) {
    if (!e[k]) ctx.addIssue({ code: 'custom', path: [k], message: 'is required when STORAGE_PROVIDER=b2' });
  }
});

export type ServerEnv = z.infer<typeof schema>;

/** Returns the list of problems (empty when valid). Pure: takes the env as an argument so it is testable. */
export function envProblems(source: Record<string, string | undefined>): string[] {
  const r = schema.safeParse(source);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.') || '(env)'} ${i.message}`);
}

/** Throws with every problem at once. Call at boot (instrumentation) and before `next build`. */
export function validateEnv(source: Record<string, string | undefined> = process.env): void {
  const problems = envProblems(source);
  if (problems.length) {
    throw new Error(`Invalid environment:\n - ${problems.join('\n - ')}`);
  }
}
