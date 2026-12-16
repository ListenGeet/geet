import { createHash } from 'node:crypto';
import { db } from '@/lib/db';
import { storage } from '@/lib/storage';

const LANGUAGES = ['en', 'pa', 'hi'] as const;
type Language = (typeof LANGUAGES)[number];
type WikidataClaim = { mainsnak?: { datavalue?: { value?: unknown } } };
type WikidataEntity = {
  labels?: Partial<Record<Language, { value?: unknown }>>;
  aliases?: Partial<Record<Language, { value?: unknown }[]>>;
  claims?: Record<string, WikidataClaim[] | undefined>;
};
type WikidataSearchEntity = {
  id?: unknown;
  label?: unknown;
  aliases?: unknown;
};
type WikidataSearchResponse = { search?: WikidataSearchEntity[] };
type WikidataDetailsResponse = { entities?: Record<string, WikidataEntity | undefined> };
type CommonsImageInfo = {
  mime?: unknown;
  thumburl?: unknown;
  descriptionurl?: unknown;
  extmetadata?: Record<string, { value?: unknown } | undefined>;
};
type CommonsPage = { fullurl?: unknown; imageinfo?: CommonsImageInfo[] };
type CommonsResponse = { query?: { pages?: Record<string, CommonsPage | undefined> } };
const REQUEST_INTERVAL_MS = 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const NEGATIVE_CACHE_MS = 90 * 24 * 60 * 60 * 1000;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_OCCUPATIONS = new Set([
  'Q177220', // singer
  'Q2252262', // rapper
  'Q639669', // musician
  'Q36834', // composer
  'Q183945', // record producer
  'Q49757', // lyricist
  'Q753110', // songwriter
  'Q1755412', // playback singer
  'Q130857', // disc jockey
]);
const USER_AGENT = () => {
  const contact = process.env.WIKIMEDIA_CONTACT?.trim();
  if (!contact) throw new Error('WIKIMEDIA_CONTACT is required for Wikimedia requests');
  return `GeetBot/1.0 (https://listengeet.com; ${contact})`;
};

export type ArtistImageStatus = 'matched' | 'none' | 'ambiguous' | 'admin' | 'existing';
export interface ArtistImageResult {
  status: ArtistImageStatus;
  wikidataId?: string;
  file?: string;
  license?: string;
  author?: string;
  sourceUrl?: string;
  path?: string;
}

export class ArtistImageError extends Error {
  /** request: network/HTTP/timeout; response: invalid Wikimedia data; database/storage: persistence failures. */
  constructor(
    message: string,
    readonly code: 'request' | 'response' | 'database' | 'storage',
  ) {
    super(message);
    this.name = 'ArtistImageError';
  }
}

export const artistImageKey = (name: string) =>
  name.normalize('NFKC').trim().toLocaleLowerCase('en');

let lastRequestStartedAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

async function wikimediaRequest(url: string): Promise<Response> {
  const run = requestQueue.then(async () => {
    const wait = Math.max(0, lastRequestStartedAt + REQUEST_INTERVAL_MS - Date.now());
    if (wait) await new Promise<void>((resolve) => setTimeout(resolve, wait));

    for (let attempt = 0; attempt < 2; attempt++) {
      let response: Response;
      const userAgent = USER_AGENT();
      lastRequestStartedAt = Date.now();
      try {
        response = await fetch(url, {
          headers: { 'User-Agent': userAgent },
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch (error) {
        const detail =
          error instanceof Error && error.name === 'TimeoutError'
            ? 'timed out'
            : 'could not be reached';
        throw new ArtistImageError(`Wikimedia request ${detail}`, 'request');
      }
      if (response.ok) return response;
      if ((response.status === 429 || response.status >= 500) && attempt === 0) {
        await response.body?.cancel();
        await new Promise<void>((resolve) => setTimeout(resolve, REQUEST_INTERVAL_MS));
        continue;
      }
      await response.body?.cancel();
      throw new ArtistImageError(`Wikimedia returned HTTP ${response.status}`, 'request');
    }
    throw new ArtistImageError('Wikimedia request failed after retry', 'request');
  });
  requestQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function wikimediaJson<T>(url: string): Promise<T> {
  const response = await wikimediaRequest(url);
  try {
    const data: unknown = await response.json();
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('Wikimedia response was not an object');
    return data as T;
  } catch {
    throw new ArtistImageError('Wikimedia returned invalid JSON', 'response');
  }
}

function normalizedValues(entity: WikidataEntity) {
  const values: string[] = [];
  for (const language of LANGUAGES) {
    const label = entity.labels?.[language]?.value;
    if (typeof label === 'string') values.push(label);
    for (const alias of entity.aliases?.[language] ?? [])
      if (typeof alias.value === 'string') values.push(alias.value);
  }
  return values;
}

function entityIds(claims: NonNullable<WikidataEntity['claims']>, property: string): string[] {
  return (claims[property] ?? []).flatMap((claim) => {
    const value = claim.mainsnak?.datavalue?.value;
    if (!value || typeof value !== 'object' || !('id' in value)) return [];
    return typeof value.id === 'string' ? [value.id] : [];
  });
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isAllowedLicense(value: string) {
  const name = value.trim();
  return (
    /^(?:CC0(?:\s|$)|Public domain(?:\b|$)|CC BY(?:-SA)?(?:\s|$))/i.test(name) &&
    !/(?:\bNC\b|non.?commercial|\bND\b|no derivatives|fair use)/i.test(name)
  );
}

function stripHtml(value: string) {
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function safeCommonsUrl(value: unknown, fallbackTitle: string) {
  if (typeof value === 'string') {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.hostname === 'commons.wikimedia.org')
        return url.toString();
    } catch {
      // Use the canonical Commons file page below.
    }
  }
  return `https://commons.wikimedia.org/wiki/${encodeURIComponent(`File:${fallbackTitle}`)}`;
}

async function readImage(response: Response, mime: string): Promise<Buffer> {
  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType && contentType !== mime)
    throw new ArtistImageError(
      'Wikimedia thumbnail MIME type did not match its metadata',
      'response',
    );
  const declaredLength = Number(response.headers.get('content-length') ?? 0);
  if (declaredLength > MAX_IMAGE_BYTES)
    throw new ArtistImageError('Wikimedia thumbnail exceeds the 2 MB limit', 'response');
  if (!response.body) throw new ArtistImageError('Wikimedia thumbnail had no body', 'response');

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_IMAGE_BYTES) {
      await reader.cancel();
      throw new ArtistImageError('Wikimedia thumbnail exceeds the 2 MB limit', 'response');
    }
    chunks.push(value);
  }
  const bytes = Buffer.concat(chunks);
  const valid =
    (mime === 'image/jpeg' && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8) ||
    (mime === 'image/png' &&
      bytes.length >= 8 &&
      bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (mime === 'image/webp' &&
      bytes.length >= 12 &&
      bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP');
  if (!valid) throw new ArtistImageError('Wikimedia thumbnail was not a valid image', 'response');
  return bytes;
}

async function cacheResult(key: string, status: 'none' | 'ambiguous') {
  const { error } = await db()
    .from('artist_image_checks')
    .upsert({ artist_key: key, checked_at: new Date().toISOString(), status });
  if (error) throw new ArtistImageError(`Artist image cache failed: ${error.message}`, 'database');
  return { status } as const;
}

export interface FetchArtistImageOptions {
  /** Resolve metadata only; does not download the thumbnail or write to storage/database. */
  dryRun?: boolean;
}

/**
 * Resolves one exact Wikidata artist, downloads a Commons thumbnail and stores it.
 * Returns none/ambiguous for cached no-match outcomes; request, database and storage
 * failures throw ArtistImageError so callers can log and retry later.
 */
export async function fetchArtistImage(
  name: string,
  options: FetchArtistImageOptions = {},
): Promise<ArtistImageResult> {
  const key = artistImageKey(name);
  if (!key) throw new ArtistImageError('Artist name is empty', 'response');

  const { data: current, error: currentError } = await db()
    .from('artist_images')
    .select('source,image_path,version')
    .eq('artist_key', key)
    .maybeSingle();
  if (currentError)
    throw new ArtistImageError(`Artist image lookup failed: ${currentError.message}`, 'database');
  if (current?.source === 'admin') return { status: 'admin' };
  if (current?.image_path) return { status: 'existing' };

  if (!options.dryRun) {
    const { data: recent, error: cacheError } = await db()
      .from('artist_image_checks')
      .select('checked_at,status')
      .eq('artist_key', key)
      .gte('checked_at', new Date(Date.now() - NEGATIVE_CACHE_MS).toISOString())
      .maybeSingle();
    if (cacheError)
      throw new ArtistImageError(
        `Artist image cache lookup failed: ${cacheError.message}`,
        'database',
      );
    if (recent) return { status: recent.status === 'ambiguous' ? 'ambiguous' : 'none' };
  }

  const candidates = new Map<string, WikidataSearchEntity>();
  for (const language of LANGUAGES) {
    const searchUrl = new URL('https://www.wikidata.org/w/api.php');
    searchUrl.search = new URLSearchParams({
      action: 'wbsearchentities',
      search: name,
      language,
      uselang: language,
      limit: '5',
      props: 'label|aliases',
      format: 'json',
    }).toString();
    const result = await wikimediaJson<WikidataSearchResponse>(searchUrl.toString());
    for (const entity of result.search ?? [])
      if (typeof entity.id === 'string') candidates.set(entity.id, entity);
  }

  const exactIds = [...candidates.values()]
    .filter((candidate) => {
      const aliases = Array.isArray(candidate.aliases) ? candidate.aliases : [];
      return [candidate.label, ...aliases].some(
        (value) => typeof value === 'string' && artistImageKey(value) === key,
      );
    })
    .map((candidate) => candidate.id)
    .filter((id): id is string => typeof id === 'string');
  if (!exactIds.length) return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');

  const detailsUrl = new URL('https://www.wikidata.org/w/api.php');
  detailsUrl.search = new URLSearchParams({
    action: 'wbgetentities',
    ids: exactIds.join('|'),
    props: 'labels|aliases|claims',
    languages: LANGUAGES.join('|'),
    format: 'json',
  }).toString();
  const details = await wikimediaJson<WikidataDetailsResponse>(detailsUrl.toString());
  const qualified = exactIds.flatMap((id) => {
    const entity = details.entities?.[id];
    if (!entity || !normalizedValues(entity).some((value) => artistImageKey(value) === key))
      return [];
    const claims = entity.claims ?? {};
    const human = entityIds(claims, 'P31').includes('Q5');
    const group = entityIds(claims, 'P31').includes('Q215380');
    const occupation = entityIds(claims, 'P106').some((id) => ALLOWED_OCCUPATIONS.has(id));
    const file = claims.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!((human && occupation) || group) || typeof file !== 'string' || !file.trim()) return [];
    return [{ id, file }];
  });

  if (!qualified.length) return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');
  if (qualified.length > 1)
    return options.dryRun ? { status: 'ambiguous' } : cacheResult(key, 'ambiguous');

  const selected = qualified[0];
  if (!selected) return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');
  const { id: wikidataId, file } = selected;
  const commonsQuery = new URL('https://commons.wikimedia.org/w/api.php');
  commonsQuery.search = new URLSearchParams({
    action: 'query',
    titles: `File:${file}`,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: '600',
    format: 'json',
  }).toString();
  const fileData = await wikimediaJson<CommonsResponse>(commonsQuery.toString());
  const page = Object.values(fileData.query?.pages ?? {}).find(
    (candidate): candidate is CommonsPage => candidate !== undefined,
  );
  const info = page?.imageinfo?.[0];
  const metadata = info?.extmetadata ?? {};
  const license = stripHtml(stringValue(metadata.LicenseShortName?.value));
  const sourceUrl = safeCommonsUrl(info?.descriptionurl ?? page?.fullurl, file);
  if (!isAllowedLicense(license))
    return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');

  const mime = info?.mime;
  if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp')
    return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');
  const extension =
    mime === 'image/jpeg'
      ? 'jpg'
      : mime === 'image/png'
        ? 'png'
        : mime === 'image/webp'
          ? 'webp'
          : null;
  if (!extension || typeof info?.thumburl !== 'string')
    return options.dryRun ? { status: 'none' } : cacheResult(key, 'none');
  let thumbnailUrl: URL;
  try {
    thumbnailUrl = new URL(info.thumburl);
  } catch {
    throw new ArtistImageError('Wikimedia thumbnail URL was invalid', 'response');
  }
  if (
    thumbnailUrl.protocol !== 'https:' ||
    !['commons.wikimedia.org', 'upload.wikimedia.org', 'thumb.wikimedia.org'].includes(
      thumbnailUrl.hostname,
    )
  )
    throw new ArtistImageError('Wikimedia thumbnail URL was not on Commons', 'response');

  const author = stripHtml(stringValue(metadata.Artist?.value)) || 'Wikimedia contributor';
  const result = { status: 'matched' as const, wikidataId, file, license, author, sourceUrl };
  if (options.dryRun) return result;

  const response = await wikimediaRequest(thumbnailUrl.toString());
  const bytes = await readImage(response, mime);
  const uploadBody = new Uint8Array(bytes.byteLength);
  uploadBody.set(bytes);
  const digest = createHash('sha256').update(key).digest('hex');
  const path = `artists/${digest}.${extension}`;

  const { data: beforeUpload, error: beforeUploadError } = await db()
    .from('artist_images')
    .select('source,version')
    .eq('artist_key', key)
    .maybeSingle();
  if (beforeUploadError)
    throw new ArtistImageError(
      `Artist image lookup failed: ${beforeUploadError.message}`,
      'database',
    );
  if (beforeUpload?.source === 'admin') return { status: 'admin' };

  const grant = await storage().signUpload(path, mime);
  let upload: Response;
  try {
    upload = await fetch(grant.url, {
      method: grant.method,
      headers: grant.headers,
      body: uploadBody,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const detail =
      error instanceof Error && error.name === 'TimeoutError'
        ? 'timed out'
        : 'could not be reached';
    throw new ArtistImageError(`Artist image storage upload ${detail}`, 'storage');
  }
  if (!upload.ok)
    throw new ArtistImageError(
      `Artist image storage upload failed with HTTP ${upload.status}`,
      'storage',
    );

  const update = {
    artist_key: key,
    image_path: path,
    version: Number(beforeUpload?.version ?? 0) + 1,
    source: 'wikimedia',
    source_url: sourceUrl,
    author,
    license,
    checked_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  if (beforeUpload?.source === 'wikimedia') {
    const { data, error } = await db()
      .from('artist_images')
      .update(update)
      .eq('artist_key', key)
      .eq('source', 'wikimedia')
      .select('artist_key')
      .maybeSingle();
    if (error) throw new ArtistImageError(`Artist image save failed: ${error.message}`, 'database');
    if (!data) return { status: 'admin' };
  } else {
    const { error } = await db().from('artist_images').insert(update);
    if (error) {
      const { data: afterConflict, error: lookupError } = await db()
        .from('artist_images')
        .select('source')
        .eq('artist_key', key)
        .maybeSingle();
      if (lookupError)
        throw new ArtistImageError(
          `Artist image lookup failed: ${lookupError.message}`,
          'database',
        );
      if (afterConflict?.source === 'admin') return { status: 'admin' };
      throw new ArtistImageError(`Artist image save failed: ${error.message}`, 'database');
    }
  }

  const { error: cacheDeleteError } = await db()
    .from('artist_image_checks')
    .delete()
    .eq('artist_key', key);
  if (cacheDeleteError)
    throw new ArtistImageError(
      `Artist image cache clear failed: ${cacheDeleteError.message}`,
      'database',
    );
  return { ...result, path };
}

export function resetArtistImageRateLimiterForTests() {
  lastRequestStartedAt = 0;
  requestQueue = Promise.resolve();
}

export async function fetchArtistImagesForCredits(credits: string) {
  const artists = new Map<string, string>();
  for (const artist of credits.split(',')) {
    const name = artist.trim();
    const key = artistImageKey(name);
    if (key && !artists.has(key)) artists.set(key, name);
  }
  for (const artist of artists.values()) {
    try {
      await fetchArtistImage(artist);
    } catch (error) {
      console.error(
        '[api] artist image fetch failed:',
        error instanceof Error ? error.message : 'unknown',
      );
    }
  }
}

export async function maybeFetchArtistImagesForCredits(credits: string) {
  if (process.env.ARTIST_IMAGE_AUTOFETCH !== 'true') return;
  await fetchArtistImagesForCredits(credits);
}
