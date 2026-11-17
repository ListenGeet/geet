// npm run check  ->  verifies env vars and that each service answers. Safe to run any time; changes nothing.
import { loadEnv } from './load-env.mjs';
loadEnv();
const E = process.env;
let fails = 0,
  warns = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => {
  fails++;
  console.log(`  ✗ ${m}`);
};
const warn = (m) => {
  warns++;
  console.log(`  ! ${m}`);
};
const need = (k) => (E[k] ? ok(k) : bad(`${k} is missing`));

console.log('\nEnvironment');
[
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STORAGE_PROVIDER',
  'STORAGE_BUCKET',
  'AI_BASE_URL',
  'AI_API_KEY',
  'AI_MODEL',
  'CRON_SECRET',
].forEach(need);
if (!E.ADMIN_EMAILS)
  warn('ADMIN_EMAILS is empty. Add at least two maintainer emails so someone can open /admin.');
else if (E.ADMIN_EMAILS.split(',').length < 2)
  warn('ADMIN_EMAILS has only one address. Continuity rule: at least two named admins.');
if (E.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_test'))
  warn('Clerk is using development keys (fine until listengeet.com is verified).');
if (E.STORAGE_PROVIDER === 'b2') {
  ['B2_KEY_ID', 'B2_APPLICATION_KEY', 'B2_BUCKET', 'B2_ENDPOINT'].forEach(need);
  if (/^[0-9a-f]{24}$/.test(E.B2_BUCKET || ''))
    bad('B2_BUCKET looks like a bucket ID. The S3 API needs the bucket NAME (see Backblaze > Buckets).');
} else if (/^[0-9a-f]{24}$/.test(E.B2_BUCKET || ''))
  warn('B2_BUCKET looks like a bucket ID, not a name. Fix before switching STORAGE_PROVIDER to b2.');

async function get(url, headers = {}) {
  try {
    return await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  } catch (e) {
    return { ok: false, status: 0, err: e.message };
  }
}

console.log('\nSupabase');
const base = E.NEXT_PUBLIC_SUPABASE_URL,
  key = E.SUPABASE_SERVICE_ROLE_KEY;
if (base && key) {
  const h = { apikey: key, Authorization: `Bearer ${key}` };
  for (const t of [
    'profiles',
    'tracks',
    'track_files',
    'friendships',
    'messages',
    'jams',
    'devices',
    'promos',
    'reports',
    'usage_daily',
  ]) {
    const r = await get(`${base}/rest/v1/${t}?select=*&limit=1`, h);
    r.ok
      ? ok(`table ${t}`)
      : bad(
          `table ${t}: ${r.status || r.err}${r.status === 404 ? ' (run supabase/migrations/001_schema.sql)' : ''}`,
        );
  }
  // Migration 002 (onboarding, favourites, history, search history, lyrics)
  for (const t of ['favorites', 'play_history', 'search_history', 'track_lyrics']) {
    const r = await get(`${base}/rest/v1/${t}?select=*&limit=1`, h);
    r.ok
      ? ok(`table ${t}`)
      : bad(
          `table ${t}: ${r.status || r.err}${r.status === 404 ? ' (run supabase/migrations/002_features.sql)' : ''}`,
        );
  }
  const col = await get(`${base}/rest/v1/profiles?select=onboarded,language,favorite_artists&limit=1`, h);
  col.ok
    ? ok('profiles.onboarded / language / favorite_artists')
    : bad('profiles is missing the onboarding columns (run supabase/migrations/002_features.sql)');
  // Migration 003 (recommendations)
  const c3 = await get(`${base}/rest/v1/play_history?select=outcome,listened_s,finished&limit=1`, h);
  c3.ok
    ? ok('play_history skip / completion columns')
    : bad('play_history is missing outcome columns (run supabase/migrations/003_recommendations.sql)');
  const c4 = await get(`${base}/rest/v1/tracks?select=language,language_source&limit=1`, h);
  c4.ok
    ? ok('tracks.language')
    : bad('tracks is missing language columns (run supabase/migrations/003_recommendations.sql)');
  const c5 = await get(`${base}/rest/v1/playlists?select=kind,generated_on&limit=1`, h);
  c5.ok
    ? ok('playlists.kind (Daily Mix)')
    : bad('playlists is missing kind (run supabase/migrations/003_recommendations.sql)');
  try {
    const rr = await fetch(`${base}/rest/v1/rpc/recommend_for_user`, {
      method: 'POST',
      headers: { ...h, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user: 'check-setup', p_limit: 1 }),
      signal: AbortSignal.timeout(10000),
    });
    rr.ok
      ? ok('function recommend_for_user')
      : bad(`function recommend_for_user: ${rr.status} (run supabase/migrations/003_recommendations.sql)`);
  } catch (e) {
    bad(`function recommend_for_user: ${e.message}`);
  }
  const b = await get(`${base}/storage/v1/bucket`, h);
  if (b.ok) {
    const list = await b.json();
    list.some((x) => x.name === (E.STORAGE_BUCKET || 'audio'))
      ? ok(`storage bucket "${E.STORAGE_BUCKET || 'audio'}"`)
      : bad(`storage bucket "${E.STORAGE_BUCKET || 'audio'}" missing`);
  } else bad(`storage API: ${b.status || b.err}`);
}

console.log('\nAI provider');
if (E.AI_BASE_URL && E.AI_API_KEY) {
  const r = await get(`${E.AI_BASE_URL.replace(/\/$/, '')}/models`, {
    Authorization: `Bearer ${E.AI_API_KEY}`,
  });
  if (r.ok) {
    const ids = (await r.json()).data?.map((m) => m.id) ?? [];
    ids.includes(E.AI_MODEL)
      ? ok(`model ${E.AI_MODEL} is listed`)
      : warn(
          `model ${E.AI_MODEL} is NOT in the provider's list. The app will fall back to AI_MODEL_FALLBACK (${E.AI_MODEL_FALLBACK || 'unset'}).`,
        );
    if (E.AI_MODEL_FALLBACK)
      ids.includes(E.AI_MODEL_FALLBACK)
        ? ok(`fallback ${E.AI_MODEL_FALLBACK} is listed`)
        : warn(`fallback ${E.AI_MODEL_FALLBACK} not listed`);
  } else warn(`could not list models (${r.status || r.err}). The key may be invalid or credits exhausted.`);
}

console.log('\nClerk');
if (E.CLERK_SECRET_KEY) {
  const r = await get('https://api.clerk.com/v1/users?limit=1', {
    Authorization: `Bearer ${E.CLERK_SECRET_KEY}`,
  });
  r.ok ? ok('secret key accepted') : bad(`Clerk rejected the key (${r.status || r.err})`);
}

console.log(`\n${fails ? 'FAILED' : 'OK'}: ${fails} problem(s), ${warns} warning(s)\n`);
process.exit(fails ? 1 : 0);
