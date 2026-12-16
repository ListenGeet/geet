import { describe, expect, it, vi } from 'vitest';
import { MediaPassManager } from './media-pass';

describe('MediaPassManager', () => {
  it('deduplicates concurrent token requests', async () => {
    const manager = new MediaPassManager();
    let resolve!: (value: { token: string; expiresAt: number }) => void;
    const fetcher = vi.fn(
      () =>
        new Promise<{ token: string; expiresAt: number }>((done) => {
          resolve = done;
        }),
    );
    const first = manager.get(fetcher);
    const second = manager.get(fetcher);
    await vi.waitFor(() => expect(resolve).toBeTypeOf('function'));
    resolve({ token: 'pass', expiresAt: Math.floor(Date.now() / 1000) + 1800 });
    await expect(first).resolves.toMatchObject({ token: 'pass' });
    await expect(second).resolves.toMatchObject({ token: 'pass' });
    expect(fetcher).toHaveBeenCalledTimes(1);
    manager.clear();
  });

  it('returns a still-valid pass while refreshing within ten minutes', async () => {
    const manager = new MediaPassManager();
    const now = Date.now();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ token: 'old', expiresAt: now / 1000 + 500 })
      .mockResolvedValueOnce({ token: 'new', expiresAt: now / 1000 + 1800 });
    await expect(manager.get(fetcher, now)).resolves.toMatchObject({ token: 'old' });
    await expect(manager.get(fetcher, now)).resolves.toMatchObject({ token: 'old' });
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await expect(manager.get(fetcher, now)).resolves.toMatchObject({ token: 'new' });
    manager.clear();
  });

  it('refreshes a cached pass in the background at the ten-minute threshold', async () => {
    vi.useFakeTimers();
    const now = 1_800_000_000_000;
    vi.setSystemTime(now);
    const manager = new MediaPassManager();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ token: 'old', expiresAt: now / 1000 + 1800 })
      .mockResolvedValueOnce({ token: 'new', expiresAt: now / 1000 + 3600 });

    await expect(manager.get(fetcher)).resolves.toMatchObject({ token: 'old' });
    await vi.advanceTimersByTimeAsync(20 * 60 * 1000);
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await expect(manager.get(fetcher)).resolves.toMatchObject({ token: 'new' });

    manager.clear();
    vi.useRealTimers();
  });

  it('clears cached passes on sign-out, including stale in-flight responses', async () => {
    const manager = new MediaPassManager();
    let resolve!: (value: { token: string; expiresAt: number }) => void;
    const pending = manager.get(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    await vi.waitFor(() => expect(resolve).toBeTypeOf('function'));
    manager.clear();
    resolve({ token: 'stale', expiresAt: Math.floor(Date.now() / 1000) + 1800 });
    await expect(pending).resolves.toBeNull();
    await expect(
      manager.get(async () => ({
        token: 'fresh',
        expiresAt: Math.floor(Date.now() / 1000) + 1800,
      })),
    ).resolves.toMatchObject({ token: 'fresh' });
    manager.clear();
  });
});
