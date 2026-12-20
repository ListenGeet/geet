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

/** An OpenAI-style SSE response, one chunk per frame. */
function sseResponse(chunks: unknown[]) {
  const body =
    chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('') + 'data: [DONE]\n\n';
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
}

const delta = (value: Record<string, unknown>) => ({ choices: [{ delta: value }] });

async function collect(events: AsyncIterable<{ type: string; text?: string; cards?: unknown }>) {
  const out: { type: string; text?: string; cards?: unknown }[] = [];
  for await (const event of events) out.push(event);
  return out;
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

    const result = await askGeet('profile-id', [{ role: 'user', content: 'Recommend a song' }]);
    await expect(collect(result.events)).resolves.toEqual([
      { type: 'text', text: 'Try these songs.' },
    ]);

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

  it('forwards text deltas as they arrive and always asks the provider to stream', async () => {
    mocks.fetch.mockResolvedValueOnce(
      sseResponse([
        delta({ content: 'Try ' }),
        delta({ content: 'these ' }),
        delta({ content: 'songs.' }),
      ]),
    );

    const result = await askGeet('profile-id', [{ role: 'user', content: 'Recommend a song' }]);
    await expect(collect(result.events)).resolves.toEqual([
      { type: 'text', text: 'Try ' },
      { type: 'text', text: 'these ' },
      { type: 'text', text: 'songs.' },
    ]);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse(mocks.fetch.mock.calls[0]![1].body as string);
    expect(body).toMatchObject({ model: 'primary-model', stream: true, tool_choice: 'auto' });
  });

  it('preserves a 3000-character assistant answer after a 2-character prompt', async () => {
    mocks.fetch.mockResolvedValueOnce(
      providerResponse(200, { choices: [{ message: { content: 'Still here.' } }] }),
    );

    const result = await askGeet('profile-id', [
      { role: 'user', content: 'Before' },
      { role: 'assistant', content: 'a'.repeat(3000) },
      { role: 'user', content: 'ok' },
    ]);
    await collect(result.events);

    const body = JSON.parse(mocks.fetch.mock.calls[0]![1].body as string);
    expect(body.messages.at(-1)).toEqual({ role: 'user', content: 'ok' });
    expect(body.messages.at(-2)).toEqual({ role: 'assistant', content: 'a'.repeat(3000) });
  });

  it('assembles fragmented tool calls, runs them, then streams the final answer', async () => {
    mocks.fetch
      .mockResolvedValueOnce(
        sseResponse([
          delta({
            tool_calls: [
              { index: 0, id: 'call_1', function: { name: 'get_track', arguments: '{"id":' } },
            ],
          }),
          delta({ tool_calls: [{ index: 0, function: { arguments: '"not-a-uuid"}' } }] }),
        ]),
      )
      .mockResolvedValueOnce(
        sseResponse([delta({ content: 'No ' }), delta({ content: 'match.' })]),
      );

    const result = await askGeet('profile-id', [{ role: 'user', content: 'Find it' }]);
    await expect(collect(result.events)).resolves.toEqual([
      { type: 'text', text: 'No ' },
      { type: 'text', text: 'match.' },
    ]);

    expect(mocks.fetch).toHaveBeenCalledTimes(2);
    const second = JSON.parse(mocks.fetch.mock.calls[1]![1].body as string);
    expect(second).toMatchObject({ stream: true, tool_choice: 'auto' });
    const toolMessage = second.messages.find((m: { role: string }) => m.role === 'tool');
    expect(toolMessage).toMatchObject({ tool_call_id: 'call_1', name: 'get_track' });
    expect(second.messages.at(-2)).toMatchObject({
      role: 'assistant',
      tool_calls: [
        { id: 'call_1', function: { name: 'get_track', arguments: '{"id":"not-a-uuid"}' } },
      ],
    });
  });

  it('does not switch to the fallback model once text has started streaming', async () => {
    const encoder = new TextEncoder();
    mocks.fetch.mockResolvedValueOnce(
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(delta({ content: 'Hi' }))}\n\n`),
            );
            setTimeout(() => controller.error(new Error('connection reset')), 5);
          },
        }),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    );

    const result = await askGeet('profile-id', [{ role: 'user', content: 'Hello' }]);
    const seen: string[] = [];
    await expect(
      (async () => {
        for await (const event of result.events) if (event.type === 'text') seen.push(event.text);
      })(),
    ).rejects.toThrow('connection reset');
    expect(seen).toEqual(['Hi']);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
});
