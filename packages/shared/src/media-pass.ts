export interface MediaPassResponse {
  token: string | null;
  expiresAt?: number;
  egressLimited?: boolean;
}

export interface MediaPass {
  token: string;
  expiresAt: number;
}

export type MediaPassFetcher = () => Promise<MediaPassResponse>;

const REFRESH_BEFORE_SECONDS = 10 * 60;

export class MediaPassManager {
  private current: MediaPass | null = null;
  private pending: Promise<MediaPass | null> | null = null;
  private generation = 0;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  get(fetcher: MediaPassFetcher, now = Date.now()): Promise<MediaPass | null> {
    const remaining = this.current ? this.current.expiresAt * 1000 - now : 0;
    if (this.current && remaining > 0) {
      if (remaining <= REFRESH_BEFORE_SECONDS * 1000) void this.refresh(fetcher);
      return Promise.resolve(this.current);
    }
    return this.refresh(fetcher);
  }

  clear(): void {
    this.generation++;
    this.current = null;
    this.pending = null;
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
  }

  private refresh(fetcher: MediaPassFetcher): Promise<MediaPass | null> {
    if (this.pending) return this.pending;
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = null;
    const generation = this.generation;
    this.pending = Promise.resolve()
      .then(fetcher)
      .then((response) => {
        if (generation !== this.generation || !response.token || response.egressLimited) {
          if (generation === this.generation) this.current = null;
          return null;
        }
        const pass = {
          token: response.token,
          expiresAt: response.expiresAt ?? 0,
        };
        if (pass.expiresAt * 1000 <= Date.now()) {
          this.current = null;
          return null;
        }
        this.current = pass;
        this.scheduleRefresh(fetcher, pass);
        return pass;
      })
      .catch(() => {
        return null;
      })
      .finally(() => {
        if (generation === this.generation) this.pending = null;
      });
    return this.pending;
  }

  private scheduleRefresh(fetcher: MediaPassFetcher, pass: MediaPass): void {
    const delay = Math.max(0, pass.expiresAt * 1000 - Date.now() - REFRESH_BEFORE_SECONDS * 1000);
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null;
      void this.refresh(fetcher);
    }, delay);
  }
}
