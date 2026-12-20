import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGithubFile, searchGithub } from './github';

describe('GitHub issue search', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sanitizes search syntax and fixes the search scope to this repository', async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ items: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetch);

    await searchGithub('release "notes" repo:someone/else');

    const url = new URL(fetch.mock.calls[0]![0] as string);
    expect(url.pathname).toBe('/search/issues');
    expect(url.searchParams.get('q')).toBe('release notes repo someone else repo:listengeet/geet');
  });

  it('returns a helpful result when GitHub rejects the query', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"message":"Validation Failed"}', { status: 422 })),
    );

    await expect(searchGithub('valid unique phrase 422')).resolves.toEqual({
      results: [],
      error: 'GitHub could not process that search. Try simpler keywords.',
    });
  });

  it('returns a clear file-path result instead of throwing on GitHub 422', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response('{"message":"Validation Failed"}', { status: 422 }));
    vi.stubGlobal('fetch', fetch);

    await expect(getGithubFile('docs/filename#section.mdx')).resolves.toEqual({
      error: 'GitHub could not read that file path.',
    });
    expect(new URL(fetch.mock.calls[0]![0] as string).pathname).toContain('%23');
  });
});
