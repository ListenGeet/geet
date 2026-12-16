import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  db: vi.fn(),
  images: new Map<string, Record<string, unknown>>(),
  checks: new Map<string, Record<string, unknown>>(),
  fetch: vi.fn(),
  stored: [] as Record<string, unknown>[],
  thumbnailHost: 'upload.wikimedia.org' as string,
}));

type MockQuery = {
  select: () => MockQuery;
  eq: (column: string, value: unknown) => MockQuery;
  gte: (column: string, value: unknown) => MockQuery;
  upsert: (value: Record<string, unknown>) => MockQuery;
  insert: (value: Record<string, unknown>) => MockQuery;
  update: (value: Record<string, unknown>) => MockQuery;
  delete: () => MockQuery;
  maybeSingle: () => Promise<unknown>;
  then: (
    resolve: (value: unknown) => unknown,
    reject: (error: unknown) => unknown,
  ) => Promise<unknown>;
};

vi.mock('@/lib/db', () => ({ db: state.db }));
vi.mock('@/lib/storage', () => ({
  storage: () => ({
    signUpload: vi.fn(async (path: string, contentType: string) => ({
      url: 'https://storage.local/upload',
      method: 'PUT',
      headers: { 'Content-Type': contentType, 'x-storage-path': path },
    })),
  }),
}));

import {
  artistImageKey,
  fetchArtistImage,
  maybeFetchArtistImagesForCredits,
  resetArtistImageRateLimiterForTests,
} from './artist-image';

function query(table: string) {
  let action = 'select';
  let payload: Record<string, unknown> | null = null;
  const filters = new Map<string, unknown>();
  const builder: MockQuery = {
    select: () => builder,
    eq: (column: string, value: unknown) => {
      filters.set(column, value);
      return builder;
    },
    gte: (column: string, value: unknown) => {
      filters.set(`gte:${column}`, value);
      return builder;
    },
    upsert: (value: Record<string, unknown>) => {
      action = 'upsert';
      payload = value;
      return builder;
    },
    insert: (value: Record<string, unknown>) => {
      action = 'insert';
      payload = value;
      return builder;
    },
    update: (value: Record<string, unknown>) => {
      action = 'update';
      payload = value;
      return builder;
    },
    delete: () => {
      action = 'delete';
      return builder;
    },
    maybeSingle: async () => execute(),
    then: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) =>
      Promise.resolve().then(execute).then(resolve, reject),
  };
  function execute() {
    const tableRows = table === 'artist_images' ? state.images : state.checks;
    const key = String(filters.get('artist_key') ?? payload?.artist_key ?? '');
    const existing = tableRows.get(key);
    if (action === 'select') {
      const since = filters.get('gte:checked_at');
      const recent =
        !since ||
        (typeof existing?.checked_at === 'string' && existing.checked_at >= String(since));
      return { data: existing && recent ? { ...existing } : null, error: null };
    }
    if (action === 'upsert') {
      tableRows.set(key, { ...existing, ...payload });
      return { data: null, error: null };
    }
    if (action === 'insert') {
      if (existing) return { data: null, error: { message: 'duplicate key' } };
      tableRows.set(key, { ...payload });
      state.stored.push({ ...payload });
      return { data: null, error: null };
    }
    if (action === 'update') {
      const matchesSource = !filters.has('source') || existing?.source === filters.get('source');
      if (existing && matchesSource) {
        tableRows.set(key, { ...existing, ...payload });
        return { data: { artist_key: key }, error: null };
      }
      return { data: null, error: null };
    }
    if (action === 'delete') {
      tableRows.delete(key);
      return { data: null, error: null };
    }
    return { data: null, error: null };
  }
  return builder;
}

const entity = (id: string, file: string) => ({
  labels: { en: { value: 'Name' } },
  aliases: { pa: [{ value: 'Ｎame' }] },
  claims: {
    P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }],
    P106: [{ mainsnak: { datavalue: { value: { id: 'Q177220' } } } }],
    P18: [{ mainsnak: { datavalue: { value: file } } }],
  },
  id,
});

function apiResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function setupFetch() {
  state.fetch.mockImplementation(async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (String(input) === 'https://storage.local/upload') {
      state.stored.push({
        path: (init?.headers as Record<string, string>)['x-storage-path'],
        contentType: (init?.headers as Record<string, string>)['Content-Type'],
      });
      return new Response(null, { status: 200 });
    }
    if (url.hostname === state.thumbnailHost)
      return new Response(Buffer.from([0xff, 0xd8, 0xff, 0x00]), {
        status: 200,
        headers: { 'content-type': 'image/jpeg' },
      });
    if (url.hostname === 'commons.wikimedia.org') {
      return apiResponse({
        query: {
          pages: {
            1: {
              fullurl: 'https://commons.wikimedia.org/wiki/File:Name.jpg',
              imageinfo: [
                {
                  mime: 'image/jpeg',
                  thumburl: `https://${state.thumbnailHost}/thumb.jpg`,
                  descriptionurl: 'https://commons.wikimedia.org/wiki/File:Name.jpg',
                  extmetadata: {
                    LicenseShortName: { value: 'CC BY-SA 4.0' },
                    Artist: { value: '<a href="/wiki/Author">Photographer &amp; Co</a>' },
                  },
                },
              ],
            },
          },
        },
      });
    }
    const params = url.searchParams;
    if (params.get('action') === 'wbsearchentities')
      return apiResponse({ search: [{ id: 'Q1', label: 'Name', aliases: ['Ｎame'] }] });
    if (params.get('action') === 'wbgetentities')
      return apiResponse({
        entities: Object.fromEntries(
          [...params.get('ids')!.split('|')].map((id) => [id, entity(id, 'Name.jpg')]),
        ),
      });
    throw new Error(`Unexpected fetch ${url}`);
  });
  vi.stubGlobal('fetch', state.fetch);
}

async function withFakeClock<T>(promise: Promise<T>) {
  await vi.runAllTimersAsync();
  return promise;
}

describe('fetchArtistImage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    state.images.clear();
    state.checks.clear();
    state.stored.length = 0;
    state.thumbnailHost = 'upload.wikimedia.org';
    state.fetch.mockReset();
    state.db.mockImplementation(() => ({ from: query }));
    process.env.WIKIMEDIA_CONTACT = 'test@example.com';
    delete process.env.ARTIST_IMAGE_AUTOFETCH;
    resetArtistImageRateLimiterForTests();
    setupFetch();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('matches exact NFKC labels and aliases across all supported search languages', async () => {
    const result = await withFakeClock(fetchArtistImage(' Ｎame '));
    const key = artistImageKey(' Ｎame ');
    expect(result).toMatchObject({
      status: 'matched',
      wikidataId: 'Q1',
      file: 'Name.jpg',
      license: 'CC BY-SA 4.0',
      author: 'Photographer & Co',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Name.jpg',
      path: `artists/${createHash('sha256').update(key).digest('hex')}.jpg`,
    });
    const searchCalls = state.fetch.mock.calls.filter(([input]) =>
      String(input).includes('wbsearchentities'),
    );
    expect(
      searchCalls.map(([input]) => new URL(String(input)).searchParams.get('language')),
    ).toEqual(['en', 'pa', 'hi']);
    const userAgent = (searchCalls[0]?.[1] as RequestInit | undefined)?.headers as
      Record<string, string> | undefined;
    expect(userAgent?.['User-Agent']).toContain('test@example.com');
    expect(state.images.get(key)).toMatchObject({
      source: 'wikimedia',
      version: 1,
      author: 'Photographer & Co',
      license: 'CC BY-SA 4.0',
    });
    expect(state.stored).toHaveLength(2);
  });

  it('skips multiple qualifying exact entities as ambiguous', async () => {
    state.fetch.mockImplementation(async (input: string | URL) => {
      const url = new URL(String(input));
      if (
        url.hostname === 'www.wikidata.org' &&
        url.searchParams.get('action') === 'wbsearchentities'
      )
        return apiResponse({
          search: [
            { id: 'Q1', label: 'Name', aliases: [] },
            { id: 'Q2', label: 'Name', aliases: [] },
          ],
        });
      if (url.hostname === 'www.wikidata.org' && url.searchParams.get('action') === 'wbgetentities')
        return apiResponse({ entities: { Q1: entity('Q1', 'A.jpg'), Q2: entity('Q2', 'B.jpg') } });
      throw new Error(`Unexpected fetch ${url}`);
    });
    const result = await withFakeClock(fetchArtistImage('Name'));
    expect(result).toEqual({ status: 'ambiguous' });
    expect(state.checks.get('name')).toMatchObject({ status: 'ambiguous' });
    expect(state.stored).toHaveLength(0);
    expect(
      state.fetch.mock.calls.some(([input]) => String(input).includes('commons.wikimedia.org')),
    ).toBe(false);
  });

  it('rejects non-commercial licenses and caches the negative result', async () => {
    state.fetch.mockImplementation(async (input: string | URL) => {
      const url = new URL(String(input));
      if (url.hostname === 'commons.wikimedia.org')
        return apiResponse({
          query: {
            pages: {
              1: {
                imageinfo: [
                  {
                    mime: 'image/jpeg',
                    thumburl: 'https://upload.wikimedia.org/thumb.jpg',
                    extmetadata: { LicenseShortName: { value: 'CC BY-NC 4.0' } },
                  },
                ],
              },
            },
          },
        });
      if (
        url.hostname === 'www.wikidata.org' &&
        url.searchParams.get('action') === 'wbsearchentities'
      )
        return apiResponse({ search: [{ id: 'Q1', label: 'Name', aliases: [] }] });
      if (url.hostname === 'www.wikidata.org' && url.searchParams.get('action') === 'wbgetentities')
        return apiResponse({ entities: { Q1: entity('Q1', 'Name.jpg') } });
      throw new Error(`Unexpected fetch ${url}`);
    });
    expect(await withFakeClock(fetchArtistImage('Name'))).toEqual({ status: 'none' });
    const callCount = state.fetch.mock.calls.length;
    expect(state.checks.get('name')).toMatchObject({ status: 'none' });
    expect(state.stored).toHaveLength(0);
    expect(await withFakeClock(fetchArtistImage('Name'))).toEqual({ status: 'none' });
    expect(state.fetch.mock.calls).toHaveLength(callCount);
  });

  it('does not request or overwrite an admin image', async () => {
    state.images.set('name', {
      artist_key: 'name',
      source: 'admin',
      image_path: 'artists/admin.jpg',
      version: 4,
    });
    expect(await fetchArtistImage('Name')).toEqual({ status: 'admin' });
    expect(state.fetch).not.toHaveBeenCalled();
    expect(state.images.get('name')).toMatchObject({ source: 'admin', version: 4 });
    expect(state.stored).toHaveLength(0);
  });

  it('does not fetch artist images when automatic fetching is disabled', async () => {
    process.env.ARTIST_IMAGE_AUTOFETCH = 'false';
    await maybeFetchArtistImagesForCredits('Name');
    expect(state.fetch).not.toHaveBeenCalled();
    expect(state.images.size).toBe(0);
    expect(state.checks.size).toBe(0);
  });

  it("accepts thumbnails served from Wikimedia's thumbnail host", async () => {
    state.thumbnailHost = 'thumb.wikimedia.org';
    const result = await withFakeClock(fetchArtistImage('Name'));
    expect(result).toMatchObject({ status: 'matched', file: 'Name.jpg' });
    expect(
      state.fetch.mock.calls.some(
        ([input]) => new URL(String(input)).hostname === 'thumb.wikimedia.org',
      ),
    ).toBe(true);
  });

  it('does not write records or storage in dry-run mode', async () => {
    const result = await withFakeClock(fetchArtistImage('Name', { dryRun: true }));
    expect(result).toMatchObject({
      status: 'matched',
      wikidataId: 'Q1',
      file: 'Name.jpg',
      license: 'CC BY-SA 4.0',
    });
    expect(state.images.size).toBe(0);
    expect(state.checks.size).toBe(0);
    expect(state.stored).toHaveLength(0);
    expect(state.fetch.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
  });
});
