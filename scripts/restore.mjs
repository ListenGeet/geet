// node scripts/restore.mjs backups/2026-11-01   ->  upserts the backup into the CURRENT database (run on an empty/staging project to test).
import { readFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './load-env.mjs';
loadEnv();
const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/restore.mjs <backup folder>');
  process.exit(1);
}
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
for (const t of ['profiles', 'tracks', 'track_files', 'playlists', 'playlist_tracks', 'promos', 'reports']) {
  const f = `${dir}/${t}.json`;
  if (!existsSync(f)) continue;
  const rows = JSON.parse(readFileSync(f, 'utf8'));
  if (!rows.length) continue;
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from(t).upsert(rows.slice(i, i + 500));
    if (error) {
      console.error(`${t}: ${error.message}`);
      process.exit(1);
    }
  }
  console.log(`${t}: restored ${rows.length}`);
}
console.log(
  'Done. Audio files are not in this backup: they stay in storage (or restore from the storage bucket).',
);
