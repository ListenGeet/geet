import { create } from 'zustand';
import type { Track } from '@/api';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';

/**
 * Phase 1 placeholder. The track-player service, queue and preview rules arrive in Phase 2;
 * screens already read `currentId` / `playing` from here so rows can show the now-playing state.
 */
interface PlayerState {
  currentId: string | null;
  playing: boolean;
}

export const usePlayerStore = create<PlayerState>(() => ({ currentId: null, playing: false }));

export function usePlayerActions() {
  const { t } = useLocale();
  return {
    /** Replaced in Phase 2 by the real track-player queue. */
    playTrack: (_track: Track, _list: Track[], _source: string): void => toast(t('player.later')),
  };
}
