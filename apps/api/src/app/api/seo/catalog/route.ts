import { ok, clientIp, fail } from '@/lib/http';
import { preflight } from '@/lib/cors';
import { limited, serverError } from '@/lib/route';
import { db } from '@/lib/db';
import { slugWithId } from '@geet/shared';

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
      .select('id,public_id,title,artist_key,artist_keys,album_id,created_at', { count: 'exact' })
      .eq('status', 'ready')
      .order('id')
      .range(rawPage * PAGE_SIZE, rawPage * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) throw new Error(`sitemap catalogue: ${error.message}`);

    const tracks = (data ?? []).map((row) => {
      if (!row.public_id) throw new Error(`Track ${row.id} is missing its public ID`);
      return {
        id: row.public_id,
        slug: slugWithId(row.title, row.public_id),
        lastModified: row.created_at,
      };
    });
    const artistDates = new Map<string, string>();
    const albumDates = new Map<string, string>();
    for (const row of data ?? []) {
      for (const key of row.artist_keys ?? (row.artist_key ? [row.artist_key] : [])) {
        if (key && row.created_at) {
          const previous = artistDates.get(key);
          if (!previous || row.created_at > previous) artistDates.set(key, row.created_at);
        }
      }
      if (row.album_id && row.created_at) {
        const previous = albumDates.get(row.album_id);
        if (!previous || row.created_at > previous) albumDates.set(row.album_id, row.created_at);
      }
    }
    const albumIds = [...albumDates.keys()];
    const [{ data: artistRows, error: artistsError }, { data: albumRows, error: albumsError }] =
      await Promise.all([
        artistDates.size
          ? db()
              .from('artists')
              .select('id,key,name')
              .in('key', [...artistDates.keys()])
          : Promise.resolve({ data: [], error: null }),
        albumIds.length
          ? db().from('albums').select('id,title,artist_id').in('id', albumIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
    if (artistsError) throw new Error(`sitemap artists: ${artistsError.message}`);
    if (albumsError) throw new Error(`sitemap albums: ${albumsError.message}`);
    const artistRowsById = new Map((artistRows ?? []).map((artist) => [artist.id, artist]));
    const albumArtistIds = [...new Set((albumRows ?? []).map((album) => album.artist_id))].filter(
      (id) => !artistRowsById.has(id),
    );
    const { data: albumArtistRows, error: albumArtistsError } = albumArtistIds.length
      ? await db().from('artists').select('id,key,name').in('id', albumArtistIds)
      : { data: [], error: null };
    if (albumArtistsError) throw new Error(`sitemap album artists: ${albumArtistsError.message}`);
    for (const artist of albumArtistRows ?? []) artistRowsById.set(artist.id, artist);
    const artists = (artistRows ?? []).flatMap((artist) => {
      const lastModified = artistDates.get(artist.key);
      return lastModified
        ? {
            id: artist.id,
            slug: slugWithId(artist.name, artist.id),
            key: artist.key,
            name: artist.name,
            lastModified,
          }
        : [];
    });
    const albums = (albumRows ?? []).flatMap((album) => {
      const artist = artistRowsById.get(album.artist_id);
      const lastModified = albumDates.get(album.id);
      return artist && lastModified
        ? {
            id: album.id,
            slug: slugWithId(album.title, album.id),
            album: album.title,
            artist: artist.name,
            artistId: artist.id,
            lastModified,
          }
        : [];
    });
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
      albums,
      playlists,
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
