// Runs before `next build`. Strict in production builds (Vercel production or REQUIRE_ENV=1); a warning elsewhere,
// so a fresh clone can still run `npm run build` without keys.
import { envProblems } from '../src/server/env';

const strict = process.env.VERCEL_ENV === 'production' || process.env.REQUIRE_ENV === '1';
const problems = envProblems(process.env);
if (problems.length) {
  const msg = `Invalid environment:\n - ${problems.join('\n - ')}`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(`[validate-env] ${msg}\n(non-strict build: continuing)`);
}
