import { fail, ok, clientIp } from '@/lib/http';
import { searchTrackRows } from '@/lib/catalogue';
import { db } from '@/lib/db';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:search`, 60, 60);
    if (blocked) return blocked;
    const url = new URL(request.url);
    const query = (url.searchParams.get('q') ?? '').trim();
    const type = url.searchParams.get('type') ?? 'all';
    const language = url.searchParams.get('language') ?? undefined;
    if (query.length > 120) return fail(request, 'invalid', 'Search up to 120 characters.');
    if (!['all', 'songs', 'artists'].includes(type))
      return fail(request, 'invalid', 'Choose songs, artists, or all results.');
    if (!query) return ok(request, { top: null, songs: [], artists: [] });
    const tracks = await searchTrackRows(query, type === 'songs' ? 30 : 100, language);
    const groups = new Map<
      string,
      { id: string; key: string; name: string; coverUrl: string; plays: number }
    >();
    for (const track of tracks) {
      for (const credit of track.artists) {
        const key = credit.name.normalize('NFKC').trim().toLocaleLowerCase('en');
        const previous = groups.get(credit.id);
        if (!previous)
          groups.set(credit.id, {
            id: credit.id,
            key,
            name: credit.name,
            coverUrl: track.coverUrl,
            plays: 1,
          });
        else previous.plays++;
      }
    }
    if (groups.size) {
      const { data: artistKeys, error: artistKeysError } = await db()
        .from('artists')
        .select('id,key')
        .in('id', [...groups.keys()]);
      if (artistKeysError) throw new Error(`search artists: ${artistKeysError.message}`);
      const { data, error } = await db()
        .from('artist_images')
        .select('artist_key,version')
        .in(
          'artist_key',
          (artistKeys ?? []).map((artist) => artist.key),
        );
      if (error) throw new Error(`search artist images: ${error.message}`);
      const idByKey = new Map((artistKeys ?? []).map((artist) => [artist.key, artist.id]));
      for (const image of data ?? []) {
        const artist = groups.get(idByKey.get(image.artist_key) ?? '');
        if (artist)
          artist.coverUrl = `/api/artists/${encodeURIComponent(artist.id)}/image?v=${image.version}`;
      }
    }
    const artists = [...groups.values()].slice(0, 20);
    return ok(request, {
      top: type === 'all' ? (tracks[0] ?? null) : null,
      songs: type === 'artists' ? [] : tracks,
      artists:
        type === 'songs'
          ? []
          : artists.map(({ id, name, coverUrl, plays }) => ({ id, name, coverUrl, plays })),
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
