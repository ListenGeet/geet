import { createHmac } from 'node:crypto';
import { db } from './db';
import { toTrackDto, trackById } from './catalogue';

type EventType =
  | 'song.published'
  | 'song.featured'
  | 'album.published'
  | 'artist.published'
  | 'playlist.published'
  | 'announcement'
  | 'maintenance'
  | 'deployment.completed'
  | 'status.changed';

type DiscordEvent = {
  eventId: string;
  type: EventType;
  [key: string]: string | undefined;
};

const SITE = 'https://listengeet.com';

export async function sendDiscordEvent(event: DiscordEvent): Promise<boolean> {
  const endpoint = process.env.DISCORD_EVENTS_URL?.trim();
  const secret = process.env.DISCORD_EVENT_SECRET;
  if (!endpoint || !secret) {
    console.warn('[discord] event delivery is not configured', {
      missingEndpoint: !endpoint,
      missingSecret: !secret,
      eventType: event.type,
    });
    return false;
  }
  if (secret.length < 32) {
    console.error('[discord] event secret must contain at least 32 characters');
    return false;
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    console.error('[discord] event endpoint is not a valid URL');
    return false;
  }
  if (
    url.protocol !== 'https:' &&
    !(process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname))
  ) {
    console.error('[discord] event endpoint must use HTTPS');
    return false;
  }

  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac('sha256', secret)
    .update(`${timestamp}.${body}`)
    .digest('hex');

  let lastStatus: number | undefined;
  let networkFailure = false;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Geet-Timestamp': timestamp,
          'X-Geet-Signature': `sha256=${signature}`,
        },
        body,
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      });
      if (response.ok) return true;
      if (response.status < 500 && response.status !== 429) {
        console.error('[discord] event receiver rejected an event', {
          eventType: event.type,
          status: response.status,
        });
        return false;
      }
      lastStatus = response.status;
      networkFailure = false;
    } catch {
      lastStatus = undefined;
      networkFailure = true;
    }
    if (attempt < 2)
      await new Promise((resolve) => setTimeout(resolve, Math.min(250 * 2 ** attempt, 2000)));
  }
  console.error('[discord] event delivery exhausted retries', {
    eventType: event.type,
    ...(lastStatus ? { status: lastStatus } : {}),
    failure: networkFailure ? 'network' : 'http',
  });
  return false;
}

function eventTime(value: string | null | undefined): string {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isNaN(parsed) ? new Date().toISOString() : new Date(parsed).toISOString();
}

async function notifyReadyTrack(
  trackId: string,
  type: 'song.published' | 'song.featured',
  eventId: string,
  kicker?: string,
) {
  const track = await trackById(trackId);
  if (!track || track.status !== 'ready') return false;
  const dto = await toTrackDto(track);
  const url = `${SITE}/t/${encodeURIComponent(track.id)}`;
  const releasedAt = new Date().toISOString();
  const shared = {
    title: dto.title,
    artist: dto.artist,
    album: dto.album ?? undefined,
    coverUrl: dto.coverUrl,
    url,
    releaseDate: releasedAt,
  };
  const deliveries: Promise<boolean>[] = [
    sendDiscordEvent({
      eventId,
      type,
      ...shared,
      ...(kicker ? { kicker } : {}),
    }),
  ];

  if (type === 'song.published' && track.album_id && track.created_at) {
    const [{ data: album, error: albumError }, { data: readyAlbumTracks, error: tracksError }] =
      await Promise.all([
        db()
          .from('albums')
          .select('id,title,created_at')
          .eq('id', track.album_id)
          .maybeSingle(),
        db()
          .from('tracks')
          .select('id,created_at')
          .eq('album_id', track.album_id)
          .eq('status', 'ready')
          .order('created_at')
          .limit(2),
      ]);
    if (albumError) throw new Error(`Discord album lookup: ${albumError.message}`);
    if (tracksError) throw new Error(`Discord published album tracks: ${tracksError.message}`);
    if (
      album &&
      Date.parse(album.created_at) === Date.parse(track.created_at) &&
      readyAlbumTracks?.length === 1 &&
      readyAlbumTracks[0]?.id === track.id
    ) {
      deliveries.push(
        sendDiscordEvent({
          eventId: `album:${album.id}:published`,
          type: 'album.published',
          title: album.title,
          artist: dto.artist,
          coverUrl: dto.coverUrl,
          url: `${SITE}/album/${encodeURIComponent(album.id)}`,
          releaseDate: releasedAt,
        }),
      );
    }
  }

  if (type === 'song.published' && track.created_at && dto.artists.length) {
    const { data: artists, error } = await db()
      .from('artists')
      .select('id,name,created_at')
      .in(
        'id',
        dto.artists.map((artist) => artist.id),
      );
    if (error) throw new Error(`Discord artist lookup: ${error.message}`);
    for (const artist of artists ?? []) {
      if (Date.parse(artist.created_at) !== Date.parse(track.created_at)) continue;
      deliveries.push(
        sendDiscordEvent({
          eventId: `artist:${artist.id}:published`,
          type: 'artist.published',
          name: artist.name,
          coverUrl: dto.coverUrl,
          url: `${SITE}/artist/${encodeURIComponent(artist.id)}`,
          releaseDate: releasedAt,
        }),
      );
    }
  }

  const results = await Promise.allSettled(deliveries);
  for (const result of results) {
    if (result.status === 'rejected')
      console.error(
        '[discord] release notification preparation failed:',
        result.reason instanceof Error ? result.reason.message : 'unknown error',
      );
  }
  return results.some((result) => result.status === 'fulfilled' && result.value);
}

export function notifyPublishedTrack(trackId: string) {
  return notifyReadyTrack(trackId, 'song.published', `track:${trackId}:published`);
}

export async function notifyFeaturedTrack(link: string, promoId: string, title: string) {
  let url: URL;
  try {
    url = new URL(link, SITE);
  } catch {
    return false;
  }
  if (url.origin !== SITE) return false;
  const parts = url.pathname.split('/').filter(Boolean);
  if (!['t', 'song'].includes(parts[0] ?? '') || !parts[1]) return false;
  let trackId: string;
  try {
    trackId = decodeURIComponent(parts[1]);
  } catch {
    return false;
  }
  return notifyReadyTrack(trackId, 'song.featured', `promo:${promoId}:featured`, title);
}

export async function notifyPublicPlaylist(
  playlistId: string,
  name: string,
  releaseDate: string,
): Promise<boolean> {
  const { count, error } = await db()
    .from('playlist_tracks')
    .select('track_id,tracks!inner(status)', { count: 'exact', head: true })
    .eq('playlist_id', playlistId)
    .eq('tracks.status', 'ready');
  if (error) throw new Error(`Discord playlist tracks lookup: ${error.message}`);
  if (!count) return false;
  return sendDiscordEvent({
    eventId: `playlist:${playlistId}:public:${releaseDate}`,
    type: 'playlist.published',
    name,
    url: `${SITE}/playlist/${encodeURIComponent(playlistId)}`,
    releaseDate: eventTime(releaseDate),
  });
}
