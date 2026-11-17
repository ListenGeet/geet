/**
 * Small in-process cache for serverless instances. Purpose: protect database and storage egress, not be a source of truth.
 * - TTL plus optional stale-while-revalidate window.
 * - In-flight de-duplication: N concurrent misses for one key trigger ONE load (no stampede).
 * - Bounded size (oldest entry evicted first).
 * A warm Vercel instance keeps this between requests; a cold one starts empty, which is always safe.
 * Never cache anything that depends on WHO is asking, unless the key includes that identity.
 */
type Entry<T> = { v: T; fresh: number; stale: number };

export class TtlCache<T> {
  private m = new Map<string, Entry<T>>();
  private inflight = new Map<string, Promise<T>>();
  constructor(private opts: { max?: number; ttlMs: number; staleMs?: number; now?: () => number }) {}
  private now() {
    return (this.opts.now ?? Date.now)();
  }

  peek(key: string): T | undefined {
    const e = this.m.get(key);
    return e && e.fresh > this.now() ? e.v : undefined;
  }

  set(key: string, v: T, ttlMs = this.opts.ttlMs) {
    const t = this.now();
    this.m.delete(key); // re-insert so Map order tracks age
    this.m.set(key, { v, fresh: t + ttlMs, stale: t + ttlMs + (this.opts.staleMs ?? 0) });
    const max = this.opts.max ?? 500;
    while (this.m.size > max) this.m.delete(this.m.keys().next().value as string);
  }

  delete(key: string) {
    this.m.delete(key);
    this.inflight.delete(key);
  }
  clear() {
    this.m.clear();
    this.inflight.clear();
  }
  get size() {
    return this.m.size;
  }

  /** Fresh hit: return it. Stale hit: return it now and refresh in the background. Miss: load once, shared by all waiters. */
  async get(key: string, load: () => Promise<T>, ttlMs?: number): Promise<T> {
    const t = this.now();
    const e = this.m.get(key);
    if (e && e.fresh > t) return e.v;
    if (e && e.stale > t) {
      void this.refresh(key, load, ttlMs).catch(() => {});
      return e.v;
    }
    return this.refresh(key, load, ttlMs);
  }

  private refresh(key: string, load: () => Promise<T>, ttlMs?: number): Promise<T> {
    const running = this.inflight.get(key);
    if (running) return running;
    const p = load()
      .then((v) => {
        this.set(key, v, ttlMs);
        return v;
      })
      .finally(() => {
        if (this.inflight.get(key) === p) this.inflight.delete(key);
      });
    this.inflight.set(key, p);
    return p;
  }
}
