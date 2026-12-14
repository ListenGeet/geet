import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./OwnerPlaylistPage', () => ({ OwnerPlaylistPage: () => null }));
vi.mock('@/components/seo/JsonLd', () => ({ JsonLd: () => null }));

import { generateMetadata } from './page';

const params = Promise.resolve({ id: 'playlist-id' });
const searchParams = Promise.resolve({});
const playlist = {
  id: 'playlist-id',
  name: 'Test playlist',
  visibility: 'public',
  tracks: [],
};
const jsonResponse = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.test');
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('playlist robots metadata', () => {
  it('allows public playlists to be indexed', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(playlist));

    const metadata = await generateMetadata({ params, searchParams });

    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it.each(['private', 'unlisted'])('noindexes %s playlists', async (visibility) => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ ...playlist, visibility }));

    const metadata = await generateMetadata({ params, searchParams });

    expect(metadata.robots).toMatchObject({ index: false });
  });

  it('noindexes missing playlists', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({}, 404));

    const metadata = await generateMetadata({ params, searchParams });

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('noindexes edit views without requesting playlist metadata', async () => {
    const fetchMock = vi.mocked(fetch);
    const metadata = await generateMetadata({
      params,
      searchParams: Promise.resolve({ edit: '1' }),
    });

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not send an X-Robots-Tag noindex header on playlist routes', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const { default: config } = await import('../../../../next.config');
    const rules = await config.headers?.();

    expect(rules?.some((rule) => rule.source === '/playlist/:path*')).toBe(false);
    const globalRule = rules?.find((rule) => rule.source === '/:path*');
    expect(
      globalRule?.headers?.some(
        (header) => header.key === 'X-Robots-Tag' && header.value.includes('noindex'),
      ),
    ).toBe(false);
  });
});
