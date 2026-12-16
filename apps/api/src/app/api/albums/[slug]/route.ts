import { db } from '@/lib/db';
import { fail, ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';
import { toTrackDtos, type TrackRow } from '@/lib/catalogue';

export const dynamic = 'force-dynamic';
const albumKey = (value: string) => value.normalize('NFKC').trim().toLocaleLowerCase('en');

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:album`, 60, 60);
    if (blocked) return blocked;
    const slug = albumKey(decodeURIComponent((await context.params).slug));
    const split = slug.lastIndexOf('--');
    if (split < 1 || slug.length > 400) return fail(request, 'not_found', 'Album not found.');
    const albumName = slug.slice(0, split);
    const artistName = slug.slice(split + 2);
    const { data, error } = await db()
      .from('tracks')
      .select('id,title,artist,album,language,genre,duration_ms,waveform,created_at,status')
      .eq('status', 'ready')
      .ilike('album', albumName)
      .ilike('artist', artistName)
      .order('created_at', { ascending: true })
      .limit(200);
    if (error) throw new Error(`album tracks: ${error.message}`);
    const tracks = (data ?? []) as TrackRow[];
    const matches = tracks.filter(
      (track) => albumKey(track.album ?? '') === albumName && albumKey(track.artist) === artistName,
    );
    if (!matches.length) return fail(request, 'not_found', 'Album not found.');
    return ok(request, {
      title: matches[0]!.album,
      artist: matches[0]!.artist,
      tracks: await toTrackDtos(matches),
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
