import { create } from 'zustand';
import { emptyQueue, type QueueState } from './queue';
import type { PreviewPhase } from './preview';
import type { SleepOption } from './sleepTimer';

/** Single source of truth for every player surface (mini player, full player, queue, jam later). */
export interface PlayerState {
  queue: QueueState;
  source: string;
  playing: boolean;
  /** Stalled for over 800 ms: the play button shows the equalizer. */
  buffering: boolean;
  loading: boolean;
  positionMs: number;
  durationMs: number;
  isPreview: boolean;
  previewPhase: PreviewPhase;
  previewEnded: boolean;
  sleep: { option: SleepOption; endsAt: number | null };
}

export const usePlayerStore = create<PlayerState>(() => ({
  queue: emptyQueue(),
  source: 'Home',
  playing: false,
  buffering: false,
  loading: false,
  positionMs: 0,
  durationMs: 0,
  isPreview: false,
  previewPhase: 'full',
  previewEnded: false,
  sleep: { option: 'off', endsAt: null },
}));

export const useCurrentTrack = () => usePlayerStore((s) => s.queue.current);
