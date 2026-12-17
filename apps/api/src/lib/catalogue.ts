import { db } from './db';
import * as repo from './repo';
import { cachedRead } from './read-cache';
import { coverKey, entityIdFromSlug, mediaUrl, slugWithId } from '@geet/shared';
import type { ArtistRef, TrackCredit } from '@geet/shared';
import { artistKey, mergeCredits, type CreditRole } from './track-credits';

export interface TrackRow {
  id: string;
  public_id?: string | null;
  album_id?: string | null;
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
  publicId?: string;
  albumId?: string;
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
const trackUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  const entityId = artistIdPattern.test(identifier) ? identifier : entityIdFromSlug(identifier);
  const byId = entityId !== null;
  const lookup = byId ? entityId : normalizedArtistKey(identifier);
  const { data, error } = await db()
    .from('artists')
    .select('id,key,name')
    .eq(byId ? 'id' : 'key', lookup)
    .maybeSingle();
  if (error) throw new Error(`artist lookup: ${error.message}`);
  if (data || byId) return data as { id: string; key: string; name: string } | null;
  const { data: alias, error: aliasError } = await db()
    .from('artists')
    .select('id,key,name')
    .contains('legacy_slugs', [lookup])
    .maybeSingle();
  if (aliasError) throw new Error(`artist legacy slug lookup: ${aliasError.message}`);
  return alias as { id: string; key: string; name: string } | null;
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
    ...(track.public_id ? { publicId: track.public_id } : {}),
    ...(track.album_id ? { albumId: track.album_id } : {}),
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
  'id,public_id,album_id,title,artist,artist_keys,album,language,genre,duration_ms,waveform,plays,artist_key,created_at,status,has_lyrics';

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

export async function albumPage(idOrLegacySlug: string) {
  const id = artistIdPattern.test(idOrLegacySlug)
    ? idOrLegacySlug
    : entityIdFromSlug(idOrLegacySlug);
  return cachedRead(`catalogue:album:${id ?? idOrLegacySlug}`, async () => {
    const client = db();
    const albumQuery = client.from('albums').select('id,title,artist_id,legacy_slugs').limit(1);
    const { data: album, error: albumError } = await (id
      ? albumQuery.eq('id', id).maybeSingle()
      : albumQuery.contains('legacy_slugs', [idOrLegacySlug]).maybeSingle());
    if (albumError) throw new Error(`album lookup: ${albumError.message}`);
    if (!album) return null;

    const [{ data: artist, error: artistError }, { data: tracks, error: tracksError }] =
      await Promise.all([
        client.from('artists').select('id,name').eq('id', album.artist_id).maybeSingle(),
        client
          .from('tracks')
          .select(TRACK_COLUMNS)
          .eq('status', 'ready')
          .eq('album_id', album.id)
          .order('created_at', { ascending: true })
          .limit(200),
      ]);
    if (artistError) throw new Error(`album artist: ${artistError.message}`);
    if (tracksError) throw new Error(`album tracks: ${tracksError.message}`);
    if (!artist || !tracks?.length) return null;
    return {
      id: album.id as string,
      slug: slugWithId(album.title, album.id),
      title: album.title as string,
      artist: artist.name as string,
      artistId: artist.id as string,
      tracks: await toTrackDtos(tracks as TrackRow[]),
    };
  });
}

export async function albumCards(limit = 24, artistId?: string) {
  const boundedLimit = Math.min(Math.max(limit, 1), 100);
  return cachedRead(`catalogue:albums:${boundedLimit}:${artistId ?? ''}`, async () => {
    let query = db()
      .from('albums')
      .select('id,title,artist_id,created_at')
      .order('created_at', { ascending: false })
      .limit(boundedLimit);
    if (artistId) query = query.eq('artist_id', artistId);
    const { data: albums, error } = await query;
    if (error) throw new Error(`album list: ${error.message}`);
    if (!albums?.length) return [];
    const albumIds = albums.map((album) => album.id);
    const artistIds = [...new Set(albums.map((album) => album.artist_id))];
    const { data: artists, error: artistsError } = await db()
      .from('artists')
      .select('id,name')
      .in('id', artistIds);
    if (artistsError) throw new Error(`album artists: ${artistsError.message}`);
    const names = new Map((artists ?? []).map((artist) => [artist.id, artist.name]));
    const covers = new Map<string, string>();
    for (let offset = 0; covers.size < albumIds.length; offset += 500) {
      const { data: trackRows, error: tracksError } = await db()
        .from('tracks')
        .select('id,album_id')
        .eq('status', 'ready')
        .in('album_id', albumIds)
        .order('album_id')
        .order('plays', { ascending: false })
        .range(offset, offset + 499);
      if (tracksError) throw new Error(`album tracks: ${tracksError.message}`);
      for (const track of trackRows ?? []) {
        if (track.album_id && !covers.has(track.album_id))
          covers.set(track.album_id, mediaUrl(coverKey(track.id)));
      }
      if (!trackRows || trackRows.length < 500) break;
    }
    return albums.flatMap((album) => {
      const artist = names.get(album.artist_id);
      if (!artist || !covers.has(album.id)) return [];
      return [
        {
          id: album.id,
          slug: slugWithId(album.title, album.id),
          title: album.title,
          artistId: album.artist_id,
          artist,
          coverUrl: covers.get(album.id),
        },
      ];
    });
  });
}

export async function relatedTracks(idOrSlug: string, limit = 12) {
  const source = await trackById(idOrSlug);
  if (!source || source.status !== 'ready') return null;
  const boundedLimit = Math.min(Math.max(limit, 1), 50);
  const related: TrackRow[] = [];
  if (source.album_id) {
    const { data, error } = await db()
      .from('tracks')
      .select(TRACK_COLUMNS)
      .eq('status', 'ready')
      .eq('album_id', source.album_id)
      .neq('id', source.id)
      .limit(boundedLimit);
    if (error) throw new Error(`related album tracks: ${error.message}`);
    related.push(...((data ?? []) as TrackRow[]));
  }
  if (source.artist_keys?.length && related.length < boundedLimit) {
    const { data, error } = await db()
      .from('tracks')
      .select(TRACK_COLUMNS)
      .eq('status', 'ready')
      .overlaps('artist_keys', source.artist_keys)
      .neq('id', source.id)
      .order('plays', { ascending: false })
      .limit(boundedLimit);
    if (error) throw new Error(`related artist tracks: ${error.message}`);
    related.push(...((data ?? []) as TrackRow[]));
  }
  const unique = new Map<string, TrackRow>();
  for (const track of related) {
    if (!unique.has(track.id)) unique.set(track.id, track);
    if (unique.size >= boundedLimit) break;
  }
  return toTrackDtos([...unique.values()]);
}

export async function publicArtistCards(limit = 24) {
  const boundedLimit = Math.min(Math.max(limit, 1), 100);
  const artists = await popularArtistCards([], boundedLimit);
  return artists.map((artist) => ({
    id: artist.artistId,
    slug: slugWithId(artist.artist, artist.artistId),
    name: artist.artist,
    coverUrl: artist.coverUrl,
  }));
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
  const publicId = artistIdPattern.test(id) ? id : entityIdFromSlug(id);
  if (!trackUuidPattern.test(id) && !publicId) return null;
  const query = db().from('tracks').select(TRACK_COLUMNS);
  const { data, error } = await (trackUuidPattern.test(id)
    ? query.eq('id', id).maybeSingle()
    : query.eq('public_id', publicId).maybeSingle());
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
