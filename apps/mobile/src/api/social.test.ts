import { describe, expect, it, vi } from 'vitest';
import { socialApi } from './social';

describe('social account APIs', () => {
  it('loads suggestions and account devices', async () => {
    const api = vi.fn().mockResolvedValue({ items: [] });
    const social = socialApi(api);
    await social.suggestions();
    await social.devices();
    expect(api).toHaveBeenNthCalledWith(1, '/api/suggestions');
    expect(api).toHaveBeenNthCalledWith(2, '/api/devices');
  });

  it('signs out other devices', async () => {
    const api = vi.fn().mockResolvedValue({ ok: true, revokedCount: 2 });
    await socialApi(api).signOutOthers();
    expect(api).toHaveBeenCalledWith('/api/devices/sign-out-others', { method: 'POST' });
  });
});
