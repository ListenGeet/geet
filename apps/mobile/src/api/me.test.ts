import { describe, expect, it, vi } from 'vitest';
import { meApi } from './me';

describe('meApi account actions', () => {
  it('uses the username and account-deletion endpoints', async () => {
    const api = vi.fn().mockResolvedValue({});
    const client = meApi(api);

    await client.username('new_name');
    await client.deleteAccount(true);

    expect(api).toHaveBeenNthCalledWith(1, '/api/me/username', {
      method: 'PUT',
      body: { username: 'new_name' },
    });
    expect(api).toHaveBeenNthCalledWith(2, '/api/me', {
      method: 'DELETE',
      body: { confirm: 'DELETE', deleteUploads: true },
    });
  });
});
