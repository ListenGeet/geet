import { ok, clientIp, fail } from '@/lib/http';
import { preflight } from '@/lib/cors';
import { limited, serverError } from '@/lib/route';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 1000;

/** Public, indexable catalogue slugs for the web sitemap. Never returns private or removed tracks. */
export async function GET(request: Request) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:seo-catalog`, 120, 60);
    if (blocked) return blocked;
    const rawPage = Number(new URL(request.url).searchParams.get('page') ?? '0');
    if (!Number.isSafeInteger(rawPage) || rawPage < 0 || rawPage > 50_000) {
      return fail(request, 'invalid', 'That sitemap page is not valid.');
    }
    const { data, count, error } = await db()
      .from('tracks')
      .select('id,artist_key,artist_keys,album,artist,created_at', { count: 'exact' })
      .eq('status', 'ready')
      .order('id')
      .range(rawPage * PAGE_SIZE, rawPage * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) throw new Error(`sitemap catalogue: ${error.message}`);

    const tracks = (data ?? []).map((row) => ({ id: row.id, lastModified: row.created_at }));
    const artistDates = new Map<string, string>();
    for (const row of data ?? []) {
      for (const key of row.artist_keys ?? (row.artist_key ? [row.artist_key] : [])) {
        if (key && row.created_at) {
          const previous = artistDates.get(key);
          if (!previous || row.created_at > previous) artistDates.set(key, row.created_at);
        }
      }
    }
    const { data: artistRows, error: artistsError } = artistDates.size
      ? await db()
          .from('artists')
          .select('id,key')
          .in('key', [...artistDates.keys()])
      : { data: [], error: null };
    if (artistsError) throw new Error(`sitemap artists: ${artistsError.message}`);
    const artists = (artistRows ?? []).flatMap((artist) => {
      const lastModified = artistDates.get(artist.key);
      return lastModified ? [{ id: artist.id, key: artist.key, lastModified }] : [];
    });
    const albumDates = new Map<string, { album: string; artist: string; lastModified: string }>();
    for (const row of data ?? []) {
      if (!row.album?.trim() || !row.artist?.trim() || !row.created_at) continue;
      const slug = `${row.album.trim().normalize('NFKC').toLocaleLowerCase('en')}--${row.artist.trim().normalize('NFKC').toLocaleLowerCase('en')}`;
      const previous = albumDates.get(slug);
      if (!previous || row.created_at > previous.lastModified)
        albumDates.set(slug, {
          album: row.album.trim(),
          artist: row.artist.trim(),
          lastModified: row.created_at,
        });
    }
    let playlists: { id: string; lastModified: string }[] = [];
    if (rawPage === 0) {
      const result = await db()
        .from('playlists')
        .select('id,updated_at')
        .eq('kind', 'user')
        .eq('visibility', 'public')
        .order('updated_at', { ascending: false })
        .limit(10_000);
      if (result.error) throw new Error(`sitemap playlists: ${result.error.message}`);
      playlists = (result.data ?? []).map((row) => ({ id: row.id, lastModified: row.updated_at }));
    }
    return ok(request, {
      count: count ?? 0,
      pageSize: PAGE_SIZE,
      tracks,
      artists,
      albums: [...albumDates].map(([slug, value]) => ({ slug, ...value })),
      playlists,
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
