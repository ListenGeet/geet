import { createClient } from '@supabase/supabase-js';
import { fetchArtistImage, artistImageKey } from '../apps/api/src/lib/artist-image.ts';

const args = process.argv.slice(2);
if (process.env.ARTIST_IMAGE_AUTOFETCH !== 'true')
  throw new Error('Set ARTIST_IMAGE_AUTOFETCH=true to run the artist image backfill');
const dryRun = args.includes('--dry-run');
const force = args.includes('--force-recheck');
let limit = Infinity;

for (let index = 0; index < args.length; index++) {
  const arg = args[index];
  if (arg === '--dry-run' || arg === '--force-recheck') continue;
  if (arg === '--limit' || arg.startsWith('--limit=')) {
    const raw = arg === '--limit' ? args[++index] : arg.slice('--limit='.length);
    limit = Number(raw);
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw new Error('--limit must be a positive integer');
    continue;
  }
  throw new Error(`Unknown option: ${arg}`);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Supabase environment is missing');
const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const displayNames = new Map();
for (let offset = 0; ; offset += 500) {
  const { data: tracks, error } = await db
    .from('tracks')
    .select('artist,artist_keys')
    .eq('status', 'ready')
    .order('id')
    .range(offset, offset + 499);
  if (error) throw new Error(`Could not read ready artists: ${error.message}`);
  for (const track of tracks ?? []) {
    const credits = String(track.artist ?? '').split(',');
    for (const artistKey of track.artist_keys ?? []) {
      const name =
        credits.find((credit) => artistImageKey(credit) === artistKey)?.trim() ?? artistKey;
      if (!displayNames.has(artistKey)) displayNames.set(artistKey, name);
    }
  }
  if (!tracks || tracks.length < 500) break;
}

const artists = [...displayNames.entries()].slice(0, limit);
const summary = { matched: 0, none: 0, ambiguous: 0, failed: 0 };
let skipped = 0;
for (const [artistKey, artist] of artists) {
  try {
    const { data: image, error: imageError } = await db
      .from('artist_images')
      .select('artist_key')
      .eq('artist_key', artistKey)
      .maybeSingle();
    if (imageError) throw imageError;
    if (image) {
      skipped++;
      continue;
    }

    if (!force) {
      const { data: recent, error: checkError } = await db
        .from('artist_image_checks')
        .select('checked_at')
        .eq('artist_key', artistKey)
        .gte('checked_at', new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
        .maybeSingle();
      if (checkError) throw checkError;
      if (recent) {
        skipped++;
        continue;
      }
    } else if (!dryRun) {
      const { error: clearError } = await db
        .from('artist_image_checks')
        .delete()
        .eq('artist_key', artistKey);
      if (clearError) throw clearError;
    }

    const result = await fetchArtistImage(artist, { dryRun });
    if (result.status in summary) summary[result.status]++;
    if (dryRun && result.status === 'matched')
      console.log(`${artist}\t${result.wikidataId}\t${result.file}\t${result.license}`);
    else if (dryRun) console.log(`${artist}\t${result.status}`);
    else if (result.status === 'admin' || result.status === 'existing') skipped++;
  } catch (error) {
    summary.failed++;
    console.error(`Failed ${artist}:`, error instanceof Error ? error.message : 'unknown error');
  }
}
console.log(`Skipped: ${skipped}`);
console.table(summary);
