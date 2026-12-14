import { create } from 'zustand';
import type { JamSnapshot } from '@/shared/social';
import type { ChannelStatus } from '@/realtime';

export type JamPhase = 'idle' | 'loading' | 'live' | 'ended' | 'error';

interface JamStore {
  jamId: string | null;
  jam: JamSnapshot | null;
  phase: JamPhase;
  connection: ChannelStatus;
  /** True once the clock offset is calibrated (positions are not trustworthy before that). */
  synced: boolean;
  error: string | null;
  /** Start tracking a jam we already have a snapshot for (after create or join). */
  enter: (snapshot: JamSnapshot) => void;
  /** Track a jam by id and let the bridge load it. */
  begin: (jamId: string) => void;
  setJam: (next: JamSnapshot | ((cur: JamSnapshot | null) => JamSnapshot | null)) => void;
  setPhase: (phase: JamPhase, error?: string | null) => void;
  setConnection: (connection: ChannelStatus) => void;
  setSynced: (synced: boolean) => void;
  clear: () => void;
}

export const useJamStore = create<JamStore>((set) => ({
  jamId: null,
  jam: null,
  phase: 'idle',
  connection: 'off',
  synced: false,
  error: null,
  enter: (snapshot) =>
    set({
      jamId: snapshot.id,
      jam: snapshot,
      phase: snapshot.endedAt ? 'ended' : 'live',
      error: null,
      synced: false,
    }),
  begin: (jamId) => set({ jamId, jam: null, phase: 'loading', error: null, synced: false }),
  setJam: (next) => set((s) => ({ jam: typeof next === 'function' ? next(s.jam) : next })),
  setPhase: (phase, error = null) => set({ phase, error }),
  setConnection: (connection) => set({ connection }),
  setSynced: (synced) => set({ synced }),
  clear: () =>
    set({ jamId: null, jam: null, phase: 'idle', connection: 'off', synced: false, error: null }),
}));

/** True while the person is in a live jam: the mini player shows the jam strip and is driven by the room. */
export const selectInJam = (s: { jamId: string | null; phase: JamPhase }): boolean =>
  s.jamId !== null && (s.phase === 'live' || s.phase === 'loading');
