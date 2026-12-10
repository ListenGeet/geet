import { create } from 'zustand';
import type { Track } from '@/api';
import type { OfflineItem } from './model';

interface OfflineState {
  hydrated: boolean;
  items: OfflineItem[];
  /** 0-100 for songs being saved right now. */
  progress: Record<string, number>;
  /** Songs whose last attempt failed (row shows Retry). */
  failed: Record<string, true>;
  bytes: number;
  /** Songs queued, saving or failed, kept so Retry has the full track. */
  pending: Record<string, Track>;
}

export const useOfflineStore = create<OfflineState>(() => ({
  hydrated: false,
  items: [],
  progress: {},
  failed: {},
  bytes: 0,
  pending: {},
}));

/** Synchronous lookup used by the playback engine to prefer the saved file. */
export const localItem = (id: string): OfflineItem | undefined =>
  useOfflineStore.getState().items.find((i) => i.id === id);
