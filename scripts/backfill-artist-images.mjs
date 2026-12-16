import { createClient } from '@supabase/supabase-js';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { fetchArtistImage } = await import('../apps/api/src/lib/artist-image.ts');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const force = args.includes('--force-recheck');
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.slice('--limit='.length)) : Infinity;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Supabase environment is missing');
const db = createClient(url, key);

const { data: rows, error } = await db.rpc('top_artists', {
  p_languages: null,
  p_limit: Number.isFinite(limit) ? limit : 50,
});
if (error) throw error;

const summary = { matched: 0, none: 0, ambiguous: 0, failed: 0 };
for (const row of (rows ?? []).slice(0, Number.isFinite(limit) ? limit : undefined)) {
  const artist = row.artist;
  const normalized = artist.normalize('NFKC').trim().toLocaleLowerCase('en');
  try {
    if (dryRun) {
      console.log(`${artist}\t(dry run)\t${normalized}`);
      continue;
    }
    if (force) {
      await db.from('artist_image_checks').delete().eq('artist_key', normalized);
    }
    const result = await fetchArtistImage(artist);
    if (result.status in summary) summary[result.status]++;
  } catch (error) {
    summary.failed++;
    console.error(`Failed ${artist}:`, error instanceof Error ? error.message : error);
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
console.table(summary);
