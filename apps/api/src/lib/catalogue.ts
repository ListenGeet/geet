import { db } from './db';
import * as repo from './repo';
import { cachedRead } from './read-cache';
import { coverKey, mediaUrl } from '@geet/shared';
import type { ArtistRef, TrackCredit } from '@geet/shared';
import { artistKey, mergeCredits, type CreditRole } from './track-credits';

export interface TrackRow {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  language: string | null;
  genre: string | null;
  duration_ms: number | null;
  waveform: number[] | null;
  plays?: number;
  artist_key?: string;
  artist_keys?: string[];
  has_lyrics?: boolean;
  created_at?: string;
  status?: string;
}

export interface TrackDto {
  id: string;
  title: string;
  artist: string;
  artists: ArtistRef[];
  credits: TrackCredit[];
  hasLyrics: boolean;
  album: string | null;
  language: string | null;
  genre: string | null;
  durationMs: number | null;
  waveform: number[] | null;
  coverUrl: string;
}

const normalizedArtistKey = artistKey;
const artistIdPattern = /^[a-z0-9]{12}$/;

function mainArtists(credits: string) {
  const found = new Set<string>();
  return credits.split(',').flatMap((part) => {
    const name = part.normalize('NFKC').trim();
    const key = normalizedArtistKey(name);
    if (!key || found.has(key)) return [];
    found.add(key);
    return [{ name, key }];
  });
}

export async function resolveArtist(idOrKey: string) {
  const identifier = idOrKey;
  const byId = artistIdPattern.test(identifier);
  const lookup = byId ? identifier : normalizedArtistKey(identifier);
  const { data, error } = await db()
    .from('artists')
    .select('id,key,name')
    .eq(byId ? 'id' : 'key', lookup)
    .maybeSingle();
  if (error) throw new Error(`artist lookup: ${error.message}`);
  return data as { id: string; key: string; name: string } | null;
}

export async function toTrackDtos(tracks: TrackRow[]): Promise<TrackDto[]> {
  if (!tracks.length) return [];
  const artistNamesByTrack = tracks.map((track) => mainArtists(track.artist));
  const keys = [...new Set(artistNamesByTrack.flatMap((credits) => credits.map(({ key }) => key)))];
  const { data, error } = keys.length
    ? await db().from('artists').select('id,key,name').in('key', keys)
    : { data: [], error: null };
  if (error) throw new Error(`track artists: ${error.message}`);
  const artistsByKey = new Map(
    ((data ?? []) as { id: string; key: string; name: string }[]).map((artist) => [
      artist.key,
      artist,
    ]),
  );
  const { data: creditRows, error: creditsError } = await db()
    .from('track_credits')
    .select('track_id,artist_id,role,position')
    .in(
      'track_id',
      tracks.map((track) => track.id),
    );
  if (creditsError) throw new Error(`track credits: ${creditsError.message}`);
  const storedCredits = (creditRows ?? []) as {
    track_id: string;
    artist_id: string;
    role: CreditRole;
    position: number;
  }[];
  const creditArtistIds = [...new Set(storedCredits.map(({ artist_id }) => artist_id))];
  const { data: creditArtists, error: creditArtistsError } = creditArtistIds.length
    ? await db().from('artists').select('id,name').in('id', creditArtistIds)
    : { data: [], error: null };
  if (creditArtistsError) throw new Error(`track credit artists: ${creditArtistsError.message}`);
  const creditNames = new Map(
    ((creditArtists ?? []) as { id: string; name: string }[]).map((artist) => [
      artist.id,
      artist.name,
    ]),
  );
  const roleCreditsByTrack = new Map<string, TrackCredit[]>();
  for (const track of tracks) {
    roleCreditsByTrack.set(
      track.id,
      mergeCredits(
        storedCredits.filter((credit) => credit.track_id === track.id),
        creditNames,
      ),
    );
  }
  return tracks.map((track, index) => ({
    id: track.id,
    title: track.title,
    artist: track.artist,
    artists: (artistNamesByTrack[index] ?? []).map(({ key }) => {
      const artist = artistsByKey.get(key);
      if (!artist) throw new Error(`Artist record is missing for track ${track.id}`);
      return { id: artist.id, name: artist.name };
    }),
    credits: roleCreditsByTrack.get(track.id) ?? [],
    hasLyrics: track.has_lyrics ?? false,
    album: track.album,
    language: track.language,
    genre: track.genre,
    durationMs: track.duration_ms,
    waveform: track.waveform,
    coverUrl: mediaUrl(coverKey(track.id)),
  }));
}

export async function toTrackDto(track: TrackRow): Promise<TrackDto> {
  const [dto] = await toTrackDtos([track]);
  if (!dto) throw new Error(`Track could not be mapped: ${track.id}`);
  return dto;
}

function rows<T>(data: unknown, error: { message: string } | null, label: string): T[] {
  if (error) throw new Error(`${label}: ${error.message}`);
  return (data as T[] | null) ?? [];
}

const TRACK_COLUMNS =
  'id,title,artist,artist_keys,album,language,genre,duration_ms,waveform,plays,artist_key,created_at,status,has_lyrics';

export async function latestTracks(
  limit = 12,
  filters: { language?: string; genre?: string } = {},
) {
  return cachedRead(
    `catalogue:latest:${limit}:${filters.language ?? ''}:${filters.genre ?? ''}`,
    async () => {
      let query = db()
        .from('tracks')
        .select(TRACK_COLUMNS)
        .eq('status', 'ready')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (filters.language) query = query.eq('language', filters.language);
      if (filters.genre) query = query.eq('genre', filters.genre);
      const data = await query;
      return toTrackDtos(rows<TrackRow>(data.data, data.error, 'latest tracks'));
    },
  );
}

export async function popularTracks(limit = 10, language?: string) {
  return cachedRead(`catalogue:popular:${limit}:${language ?? ''}`, async () => {
    const { data, error } = await db().rpc('popular_tracks', {
      p_language: language ?? null,
      p_days: 7,
      p_limit: limit,
    });
    return toTrackDtos(rows<TrackRow>(data, error, 'popular tracks'));
  });
}

export async function randomTracks(limit = 30, language?: string) {
  const { data, error } = await db().rpc('random_tracks', {
    p_language: language ?? null,
    p_limit: limit,
  });
  return toTrackDtos(rows<TrackRow>(data, error, 'random tracks'));
}

export async function searchTrackRows(query: string, limit = 30, language?: string) {
  const boundedLimit = Math.min(Math.max(limit, 1), 100);
  return cachedRead(`catalogue:search:${boundedLimit}:${language ?? ''}:${query}`, async () => {
    const { data, error } = await db().rpc('search_tracks', {
      p_q: query,
      p_language: language ?? null,
      p_limit: boundedLimit,
      p_offset: 0,
    });
    return toTrackDtos(rows<TrackRow>(data, error, 'track search'));
  });
}

export async function artistPage(idOrKey: string) {
  const artist = await resolveArtist(idOrKey);
  if (!artist) return null;
  return cachedRead(`catalogue:artist:${artist.id}`, async () => {
    const { data, error } = await db()
      .from('tracks')
      .select(TRACK_COLUMNS)
      .eq('status', 'ready')
      .contains('artist_keys', [artist.key])
      .order('plays', { ascending: false })
      .limit(100);
    const tracks = rows<TrackRow>(data, error, 'artist tracks');
    if (!tracks.length) return null;
    const { count, error: countError } = await db()
      .from('tracks')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'ready')
      .contains('artist_keys', [artist.key]);
    if (countError) throw new Error(`artist track count: ${countError.message}`);
    const { data: image, error: imageError } = await db()
      .from('artist_images')
      .select('image_path,version,source,source_url,author,license')
      .eq('artist_key', artist.key)
      .maybeSingle();
    if (imageError) throw new Error(`artist image: ${imageError.message}`);
    return {
      id: artist.id,
      name: artist.name,
      trackCount: count ?? tracks.length,
      imageUrl: image
        ? `/api/artists/${encodeURIComponent(artist.id)}/image?v=${image.version}`
        : null,
      imageCredit:
        image?.source === 'wikimedia'
          ? {
              author: image.author ?? 'Wikimedia contributor',
              license: image.license ?? 'Wikimedia Commons',
              url: image.source_url ?? 'https://commons.wikimedia.org/',
            }
          : null,
      tracks: await toTrackDtos(tracks),
    };
  });
}

export async function browseValues(column: 'language' | 'genre') {
  return cachedRead(`catalogue:browse:${column}`, async () => {
    const { data, error } = await db()
      .from('tracks')
      .select(column)
      .eq('status', 'ready')
      .not(column, 'is', null)
      .order(column)
      .limit(2000);
    const values = rows<Record<string, string | null>>(data, error, `browse ${column}`);
    return [...new Set(values.map((row) => row[column]?.trim()).filter((v): v is string => !!v))];
  });
}

export async function popularArtistCards(languages: string[], limit = 12) {
  const languageKey = [...languages].sort().join(',');
  return cachedRead(`catalogue:artist-cards:${limit}:${languageKey}`, async () => {
    const artists = await repo.topArtists(languages, limit);
    if (!artists.length) return [];
    const { data, error } = await db()
      .from('tracks')
      .select('artist_keys,id,plays')
      .eq('status', 'ready')
      .overlaps(
        'artist_keys',
        artists.map((artist) => artist.artistKey),
      )
      .order('plays', { ascending: false })
      .limit(limit * 8);
    if (error) throw new Error(`popular artist covers: ${error.message}`);
    const covers = new Map<string, string>();
    for (const row of (data ?? []) as { artist_keys: string[]; id: string }[])
      for (const key of row.artist_keys ?? [])
        if (!covers.has(key)) covers.set(key, mediaUrl(coverKey(row.id)));
    const { data: images, error: imageError } = await db()
      .from('artist_images')
      .select('artist_key,version')
      .in(
        'artist_key',
        artists.map((artist) => artist.artistKey),
      );
    if (imageError) throw new Error(`popular artist images: ${imageError.message}`);
    const imageVersions = new Map((images ?? []).map((row) => [row.artist_key, row.version]));
    return artists.map((artist) => ({
      ...artist,
      coverUrl: imageVersions.has(artist.artistKey)
        ? `/api/artists/${encodeURIComponent(artist.artistId)}/image?v=${imageVersions.get(artist.artistKey)}`
        : (covers.get(artist.artistKey) ??
          'https://cdn.listengeet.com/illustrations/cover-fallback.svg'),
    }));
  });
}

export async function trackById(id: string) {
  const { data, error } = await db()
    .from('tracks')
    .select(TRACK_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(`track lookup: ${error.message}`);
  return data ? (data as TrackRow) : null;
}

export async function lyricsByTrack(id: string) {
  const { data, error } = await db()
    .from('track_lyrics')
    .select('plain,synced,source')
    .eq('track_id', id)
    .maybeSingle();
  if (error) throw new Error(`track lyrics: ${error.message}`);
  return (data as { plain: string | null; synced: unknown | null; source: string } | null) ?? null;
}
