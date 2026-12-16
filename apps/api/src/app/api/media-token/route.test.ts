import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  authenticate: vi.fn(),
  limited: vi.fn(),
  egressLimited: vi.fn(),
  loadProfile: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({ authenticate: state.authenticate }));
vi.mock('@/lib/route', () => ({ limited: state.limited }));
vi.mock('@/lib/egress', () => ({ isEgressLimited: state.egressLimited }));
vi.mock('@/lib/me', () => ({ loadOrCreateProfile: state.loadProfile }));

import { GET } from './route';

const request = () => new Request('https://api.example.test/api/media-token');

beforeEach(() => {
  state.authenticate.mockReset().mockResolvedValue({ sub: 'user-id' });
  state.limited.mockReset().mockResolvedValue(null);
  state.egressLimited.mockReset().mockResolvedValue(false);
  state.loadProfile.mockReset().mockResolvedValue({ id: 'profile-id' });
  process.env.MEDIA_SIGNING_SECRET = 'test-secret-with-more-than-thirty-two-characters';
  process.env.CORS_ORIGINS = 'https://app.example.test';
});

describe('GET /api/media-token', () => {
  it('issues a 30-minute base64url HMAC pass for signed-in users', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T00:00:00Z'));
    const response = await GET(request());
    const body = await response.json();
    const expectedExpiry = Math.floor(Date.now() / 1000) + 1800;
    const signature = createHmac('sha256', process.env.MEDIA_SIGNING_SECRET!)
      .update(`media.${expectedExpiry}`)
      .digest('base64url');
    expect(body).toEqual({ token: `${expectedExpiry}.${signature}`, expiresAt: expectedExpiry });
    expect(response.headers.get('cache-control')).toBe('no-store');
    vi.useRealTimers();
  });

  it('returns a null pass when the egress cap is reached', async () => {
    state.egressLimited.mockResolvedValue(true);
    const response = await GET(request());
    expect(await response.json()).toEqual({ token: null, egressLimited: true });
  });

  it('rejects guests and reports missing signing configuration explicitly', async () => {
    state.authenticate.mockResolvedValueOnce(null);
    expect((await GET(request())).status).toBe(401);
    delete process.env.MEDIA_SIGNING_SECRET;
    expect((await GET(request())).status).toBe(500);
  });
});
