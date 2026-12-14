/** Jam endpoints (apps/api/src/app/api/jams/**). Every mutation answers with a fresh JamSnapshot. */
import type { JamSnapshot } from '@/shared/social';
import type { Api } from './client';

export interface JamStateBody {
  trackId?: string;
  positionMs: number;
  isPlaying: boolean;
  expectedVersion: number;
}

export const jamsApi = (api: Api) => ({
  create: (trackId?: string) =>
    api<JamSnapshot>('/api/jams', { method: 'POST', body: trackId ? { trackId } : {} }),
  join: (code: string) =>
    api<JamSnapshot>('/api/jams/join', {
      method: 'POST',
      body: { code: code.trim().toUpperCase() },
    }),
  get: (id: string) => api<JamSnapshot>(`/api/jams/${id}`),
  /** A stale `expectedVersion` fails with 429 `rate_limited` ("Playback state changed on another device"). */
  setState: (id: string, body: JamStateBody) =>
    api<JamSnapshot>(`/api/jams/${id}/state`, { method: 'POST', body }),
  addToQueue: (id: string, trackId: string) =>
    api<JamSnapshot>(`/api/jams/${id}/queue`, { method: 'POST', body: { trackId } }),
  removeQueueItem: (id: string, itemId: string) =>
    api<JamSnapshot>(`/api/jams/${id}/queue/${itemId}`, { method: 'DELETE' }),
  reorderQueue: (id: string, itemIds: string[]) =>
    api<JamSnapshot>(`/api/jams/${id}/queue/order`, { method: 'PUT', body: { itemIds } }),
  setControls: (id: string, controls: 'host' | 'everyone') =>
    api<JamSnapshot>(`/api/jams/${id}`, { method: 'PATCH', body: { controls } }),
  leave: (id: string) => api<{ ok: boolean }>(`/api/jams/${id}/leave`, { method: 'POST' }),
  end: (id: string) => api<{ ok: boolean }>(`/api/jams/${id}/end`, { method: 'POST' }),
  invite: (id: string, toIds: string[]) =>
    api<{ ok: boolean; invited: number }>(`/api/jams/${id}/invite`, {
      method: 'POST',
      body: { toIds },
    }),
  time: () => api<{ now: number }>('/api/time'),
});

/** Version conflict from POST /state: the API reuses 429 for it. Reload the snapshot, do not retry blindly. */
export const isVersionConflict = (err: unknown): boolean =>
  typeof err === 'object' &&
  err !== null &&
  (err as { status?: number; code?: string }).status === 429 &&
  (err as { code?: string }).code === 'rate_limited';
