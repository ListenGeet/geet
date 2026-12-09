import { db } from '@/lib/db';
import { fail, ok, clientIp } from '@/lib/http';
import { limited, serverError } from '@/lib/route';
import { preflight } from '@/lib/cors';
import { toTrackDto, type TrackRow } from '@/lib/catalogue';
import { availablePlaylistTracks, canReadSharedPlaylist } from '@/lib/public-playlists';

export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const blocked = await limited(request, `ip:${clientIp(request)}:public-playlist`, 60, 60);
    if (blocked) return blocked;
    const { id } = await context.params;
    if (!uuid.test(id)) return fail(request, 'not_found', 'Playlist not found.');
    const { data, error } = await db()
      .from('playlists')
      .select('id,name,visibility,updated_at,playlist_tracks(track_id,position,tracks(*))')
      .eq('id', id)
      .eq('kind', 'user')
      .in('visibility', ['public', 'unlisted'])
      .maybeSingle();
    if (error) throw new Error(`public playlist: ${error.message}`);
    if (!data || !canReadSharedPlaylist(data.visibility))
      return fail(request, 'not_found', 'Playlist not found.');
    const rows = (data.playlist_tracks ?? []) as unknown as {
      track_id: string;
      position: number;
      tracks: TrackRow | null;
    }[];
    const tracks = availablePlaylistTracks(rows).map((row) => ({
      ...toTrackDto(row.tracks),
      position: row.position,
    }));
    return ok(request, {
      id: data.id,
      name: data.name,
      visibility: data.visibility,
      updatedAt: data.updated_at,
      tracks,
    });
  } catch (error) {
    return serverError(request, error);
  }
}

export function OPTIONS(request: Request) {
  return preflight(request);
}
