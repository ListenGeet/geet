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

  it('loads notifications and marks them read', async () => {
    const api = vi.fn().mockResolvedValue({ items: [], unreadCount: 0 });
    const social = socialApi(api);
    await social.notifications();
    await social.markNotificationsRead();
    expect(api).toHaveBeenNthCalledWith(1, '/api/notifications');
    expect(api).toHaveBeenNthCalledWith(2, '/api/notifications/read', { method: 'POST' });
  });

  it('loads and unblocks profile ids', async () => {
    const api = vi.fn().mockResolvedValue({ items: [] });
    const social = socialApi(api);
    await social.blocks();
    await social.unblock('profile-1');
    expect(api).toHaveBeenNthCalledWith(1, '/api/blocks');
    expect(api).toHaveBeenNthCalledWith(2, '/api/blocks/profile-1', { method: 'DELETE' });
  });
});
