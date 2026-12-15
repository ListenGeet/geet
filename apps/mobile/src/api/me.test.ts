import { describe, expect, it, vi } from 'vitest';
import { meApi } from './me';

describe('meApi', () => {
  it('sets a username with PUT', async () => {
    const api = vi.fn().mockResolvedValue({ username: 'hardeep' });
    await meApi(api).setUsername('hardeep');
    expect(api).toHaveBeenCalledWith('/api/me/username', {
      method: 'PUT',
      body: { username: 'hardeep' },
    });
  });

  it('checks encoded username availability', async () => {
    const api = vi.fn().mockResolvedValue({ available: true, yours: false, problem: null });
    await meApi(api).usernameAvailable('hardeep');
    expect(api).toHaveBeenCalledWith('/api/usernames/hardeep/available');
  });

  it('patches profile fields', async () => {
    const api = vi.fn().mockResolvedValue({ onboarded: true });
    await meApi(api).patch({ onboarded: true, musicLanguages: ['pa', 'hi'] });
    expect(api).toHaveBeenCalledWith('/api/me', {
      method: 'PATCH',
      body: { onboarded: true, musicLanguages: ['pa', 'hi'] },
    });
  });
});
