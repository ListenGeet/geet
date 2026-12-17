import { createClient } from '@supabase/supabase-js';

const [report, ...args] = process.argv.slice(2);
if (!['albums', 'duplicates'].includes(report))
  throw new Error('Choose a report: albums or duplicates');
if (args.length !== 1 || args[0] !== '--dry-run')
  throw new Error('This report is read-only and requires --dry-run');
if (process.env.SEO_REPORT_NON_PRODUCTION !== 'true')
  throw new Error('Set SEO_REPORT_NON_PRODUCTION=true only for a non-production database');

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key)
  throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
const hostname = new URL(url).hostname.toLowerCase();
if (hostname === 'listengeet.com' || hostname.endsWith('.listengeet.com'))
  throw new Error('SEO catalogue reports cannot target the production site');

const db = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const tracks = [];
for (let offset = 0; ; offset += 500) {
  const { data, error } = await db
    .from('tracks')
    .select('id,title,artist,album,status')
    .order('id')
    .range(offset, offset + 499);
  if (error) throw new Error(`Could not read tracks: ${error.message}`);
  tracks.push(...(data ?? []));
  if (!data || data.length < 500) break;
}

const normalize = (value) => value.normalize('NFKC').trim().toLocaleLowerCase('en');
const firstArtist = (track) =>
  String(track.artist ?? '')
    .split(',')[0]
    .trim();

if (report === 'albums') {
  const groups = new Map();
  for (const track of tracks) {
    const title = String(track.album ?? '').trim();
    const artist = firstArtist(track);
    if (!title || !artist) continue;
    const key = `${normalize(title)}\u0000${normalize(artist)}`;
    const group = groups.get(key) ?? { title, artist, trackIds: [] };
    group.trackIds.push(track.id);
    groups.set(key, group);
  }
  const rows = [...groups.values()]
    .sort((a, b) => normalize(a.title).localeCompare(normalize(b.title), 'en'))
    .map(({ title, artist, trackIds }) => ({
      album: title,
      firstCreditedArtist: artist,
      trackCount: trackIds.length,
      trackIds: trackIds.join(', '),
    }));
  console.log(`Read-only dry run: ${tracks.length} tracks, ${rows.length} album groups`);
  console.table(rows);
} else {
  const groups = new Map();
  for (const track of tracks) {
    const title = String(track.title ?? '').trim();
    const artist = firstArtist(track);
    if (!title || !artist) continue;
    const key = `${normalize(title)}\u0000${normalize(artist)}`;
    const group = groups.get(key) ?? { title, artist, tracks: [] };
    group.tracks.push(track);
    groups.set(key, group);
  }
  const rows = [...groups.values()]
    .filter((group) => group.tracks.length > 1)
    .sort((a, b) => normalize(a.title).localeCompare(normalize(b.title), 'en'))
    .map(({ title, artist, tracks: matches }) => ({
      title,
      firstCreditedArtist: artist,
      count: matches.length,
      albums: [...new Set(matches.map((track) => track.album || '(no album)'))].join(' | '),
      records: matches.map((track) => `${track.id} [${track.status}]`).join(' | '),
    }));
  console.log(`Read-only dry run: ${tracks.length} tracks, ${rows.length} duplicate candidates`);
  console.table(rows);
}
