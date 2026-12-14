import { beforeEach, describe, expect, it, vi } from 'vitest';

const remove = vi.hoisted(() => vi.fn());
vi.mock('./storage', () => ({ storage: () => ({ remove }) }));

import { removeStoredTrackPathsWithRetry } from './track-storage';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('removeStoredTrackPathsWithRetry', () => {
  it('retries once after a storage failure', async () => {
    remove.mockRejectedValueOnce(new Error('temporary failure')).mockResolvedValueOnce(undefined);

    await expect(removeStoredTrackPathsWithRetry(['tracks/a/full.m4a'])).resolves.toBeUndefined();

    expect(remove).toHaveBeenCalledTimes(2);
    expect(remove).toHaveBeenLastCalledWith(['tracks/a/full.m4a']);
  });

  it('surfaces the final storage failure', async () => {
    const failure = new Error('storage unavailable');
    remove.mockRejectedValue(failure);

    await expect(removeStoredTrackPathsWithRetry(['tracks/a/full.m4a'])).rejects.toBe(failure);
    expect(remove).toHaveBeenCalledTimes(2);
  });
});
