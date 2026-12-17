import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  rpc: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock('./db', () => ({
  db: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: mocks.maybeSingle,
          }),
        }),
      }),
    }),
    rpc: mocks.rpc,
  }),
}));

import { askGeet } from './ai';

function providerResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('askGeet provider fallback', () => {
  beforeEach(() => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'primary-model';
    process.env.AI_MODEL_FALLBACK = 'fallback-model';
    mocks.maybeSingle.mockResolvedValue({ data: { ai_count: 0 }, error: null });
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    vi.stubGlobal('fetch', mocks.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses the fallback model after a provider 400', async () => {
    mocks.fetch
      .mockResolvedValueOnce(providerResponse(400, { error: 'unsupported request' }))
      .mockResolvedValueOnce(
        providerResponse(200, { choices: [{ message: { content: 'Try these songs.' } }] }),
      );

    await expect(
      askGeet('profile-id', [{ role: 'user', content: 'Recommend a song' }]),
    ).resolves.toMatchObject({ text: ['Try these songs.'] });

    const requestedModels = mocks.fetch.mock.calls.map(([url, init]) => {
      expect(url).toBe('https://integrate.api.nvidia.com/v1/chat/completions');
      return JSON.parse(init.body as string).model;
    });
    expect(requestedModels).toEqual(['primary-model', 'fallback-model']);
  });

  it('does not retry authentication failures on the fallback model', async () => {
    mocks.fetch.mockResolvedValueOnce(providerResponse(401, { error: 'unauthorized' }));

    await expect(
      askGeet('profile-id', [{ role: 'user', content: 'Recommend a song' }]),
    ).rejects.toThrow('AI provider status 401');
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
});
