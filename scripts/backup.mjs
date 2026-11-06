// npm run backup  ->  ./backups/<date>/*.json. Catalog + config only. No credentials, no messages, no emails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './load-env.mjs';
loadEnv();
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const dir = `backups/${new Date().toISOString().slice(0, 10)}`;
mkdirSync(dir, { recursive: true });
const tables = {
  profiles: 'id,username,display_name,role,created_at',
  tracks: '*',
  track_files: '*',
  playlists: '*',
  playlist_tracks: '*',
  promos: '*',
  track_lyrics: '*',
  favorites: '*',
  reports: 'id,track_id,reason,status,created_at',
};
for (const [t, cols] of Object.entries(tables)) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from(t)
      .select(cols)
      .range(from, from + 999);
    if (error) {
      console.error(t, error.message);
      process.exit(1);
    }
    rows.push(...data);
    if (data.length < 1000) break;
  }
  writeFileSync(`${dir}/${t}.json`, JSON.stringify(rows, null, 1));
  console.log(`${t}: ${rows.length} rows`);
}
console.log(`Backup written to ${dir}`);
