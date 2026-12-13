import { useMemo } from 'react';
import { jamsApi, type Track } from '@/api';
import { useSession } from '@/auth';
import * as engine from '@/player/engine';
import type { JamSnapshot } from '@/shared/social';
import { useJamStore } from './store';

/** Everything the jam screens do. State flows back through Realtime and the API's snapshots. */
export function useJamActions() {
  const { api } = useSession();
  const endpoints = useMemo(() => jamsApi(api), [api]);

  /** One jam at a time: leave the current one (best effort) before entering another. */
  async function enter(snapshot: JamSnapshot): Promise<JamSnapshot> {
    const { jamId } = useJamStore.getState();
    if (jamId && jamId !== snapshot.id) await endpoints.leave(jamId).catch(() => undefined);
    useJamStore.getState().enter(snapshot);
    return snapshot;
  }

  async function leaveLocal(pause: boolean) {
    useJamStore.getState().clear(); // the bridge's cleanup removes the engine hooks
    if (pause) await engine.pauseLocal().catch(() => undefined);
  }

  return {
    endpoints,
    create: async (trackId?: string) => enter(await endpoints.create(trackId)),
    join: async (code: string) => enter(await endpoints.join(code)),
    leave: async () => {
      const id = useJamStore.getState().jamId;
      if (id) await endpoints.leave(id).catch(() => undefined);
      await leaveLocal(true);
    },
    end: async () => {
      const id = useJamStore.getState().jamId;
      if (id) await endpoints.end(id);
      await leaveLocal(true);
    },
    dismiss: () => leaveLocal(false),
    addSong: (track: Pick<Track, 'id'>) => {
      const id = useJamStore.getState().jamId;
      return id ? endpoints.addToQueue(id, track.id) : Promise.reject(new Error('no jam'));
    },
  };
}
