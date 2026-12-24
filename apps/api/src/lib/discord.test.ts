import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { sendDiscordEvent } from './discord';

const originalEndpoint = process.env.DISCORD_EVENTS_URL;
const originalSecret = process.env.DISCORD_EVENT_SECRET;
const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalEndpoint === undefined) delete process.env.DISCORD_EVENTS_URL;
  else process.env.DISCORD_EVENTS_URL = originalEndpoint;
  if (originalSecret === undefined) delete process.env.DISCORD_EVENT_SECRET;
  else process.env.DISCORD_EVENT_SECRET = originalSecret;
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

describe('sendDiscordEvent', () => {
  it('sends a timestamped HMAC-signed event and rejects redirects', async () => {
    process.env.DISCORD_EVENTS_URL = 'https://discord-bot.example/events';
    process.env.DISCORD_EVENT_SECRET = 's'.repeat(40);
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      sendDiscordEvent({
        eventId: 'track:123:published',
        type: 'song.published',
        title: 'Track',
      }),
    ).resolves.toBe(true);

    const [url, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
    const body = options.body as string;
    const timestamp = new Headers(options.headers).get('X-Geet-Timestamp');
    expect(url.toString()).toBe('https://discord-bot.example/events');
    expect(options.redirect).toBe('error');
    expect(timestamp).toMatch(/^\d{10}$/u);
    expect(new Headers(options.headers).get('X-Geet-Signature')).toBe(
      `sha256=${createHmac('sha256', process.env.DISCORD_EVENT_SECRET!)
        .update(`${timestamp}.${body}`)
        .digest('hex')}`,
    );
  });

  it('does not send credentials to an insecure production endpoint', async () => {
    process.env.NODE_ENV = 'production';
    process.env.DISCORD_EVENTS_URL = 'http://127.0.0.1:8787/events';
    process.env.DISCORD_EVENT_SECRET = 's'.repeat(40);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const warning = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      sendDiscordEvent({ eventId: 'test', type: 'announcement' }),
    ).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    warning.mockRestore();
  });
});
