import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ApiError, jamsApi, type Track } from '@/api';
import { isVersionConflict } from '@/api/jams';
import { useSession } from '@/auth';
import { toast } from '@/components/Toast';
import { useLocale } from '@/i18n';
import * as engine from '@/player/engine';
import { usePlayerStore } from '@/player/store';
import { useChannel } from '@/realtime';
import type { JamSnapshot } from '@/shared/social';
import { DRIFT_NUDGE_LOW_MS, DRIFT_SEEK_THRESHOLD_MS } from '@/shared/social';
import { everyoneAdvanceDelayMs, planControl, planEnded } from './control';
import { applyJamRow, type JamRow } from './state';
import { useJamStore } from './store';
import { JamSyncEngine } from './sync';

/**
 * Mounted once in the app shell. While a jam is active (even with the room screen closed) it owns:
 * the Realtime channel `jam:<id>`, the clock-offset sync engine, the drift loop, and the player
 * engine's jam hooks (transport presses and end-of-song). Closing the room screen does not leave
 * the jam; "Leave jam" and "End jam" do.
 */
export function JamBridge() {
  const { api, me, status } = useSession();
  const { t } = useLocale();
  const jamId = useJamStore((s) => s.jamId);
  const phase = useJamStore((s) => s.phase);
  const synced = useJamStore((s) => s.synced);
  const jamKey = useJamStore((s) => (s.jam ? `${s.jam.version}|${s.jam.trackId}` : ''));
  const endpoints = useMemo(() => jamsApi(api), [api]);
  const myId = me?.id ?? null;

  const tRef = useRef(t);
  tRef.current = t;
  const syncRef = useRef<JamSyncEngine | null>(null);
  const applySeq = useRef(0);
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const store = useJamStore;

  const accept = useCallback(
    (snap: JamSnapshot) => {
      store.getState().setJam((cur) => (cur && snap.version < cur.version ? cur : snap));
      if (snap.endedAt) store.getState().setPhase('ended');
    },
    [store],
  );

  const reload = useCallback(async () => {
    const id = store.getState().jamId;
    if (!id) return;
    try {
      const snap = await endpoints.get(id);
      accept(snap);
      if (store.getState().phase === 'loading') store.getState().setPhase('live');
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 410)) {
        store.getState().setPhase('ended');
      } else if (!store.getState().jam) {
        store.getState().setPhase('error', err instanceof ApiError ? err.message : null);
      }
    }
  }, [accept, endpoints, store]);

  const scheduleReload = useCallback(() => {
    if (reloadTimer.current) clearTimeout(reloadTimer.current);
    reloadTimer.current = setTimeout(() => void reload(), 150);
  }, [reload]);

  /** Puts this device where the room is: loads the room's song, seeks past 80 ms of drift, matches play/pause. */
  const applyRoom = useCallback(
    async (jam: JamSnapshot) => {
      const sync = syncRef.current;
      if (!sync) return;
      const seq = ++applySeq.current;
      const stale = () => seq !== applySeq.current;
      if (!jam.trackId) {
        if (engine.isPlayingLocally()) await engine.pauseLocal();
        return;
      }
      const target = () =>
        sync.computeTargetPositionMs(jam.positionMs, jam.isPlaying, jam.updatedAt);
      const localId = usePlayerStore.getState().queue.current?.id;
      if (localId !== jam.trackId) {
        let track: Track | null = jam.currentTrack;
        if (!track) {
          try {
            track = (await api<{ track: Track }>(`/api/tracks/${jam.trackId}`)).track;
          } catch {
            toast(tRef.current('jam.songUnavailable'));
            return;
          }
        }
        if (stale()) return;
        await engine.playJamTrack(track, target(), jam.isPlaying);
        if (stale() || !jam.isPlaying) return;
        // Loading took a moment: the room moved on, catch up once.
        const again = target();
        if (Math.abs(again - engine.localPositionMs()) > DRIFT_SEEK_THRESHOLD_MS)
          await engine.seekLocal(again);
        return;
      }
      const want = target();
      if (Math.abs(want - engine.localPositionMs()) > DRIFT_NUDGE_LOW_MS)
        await engine.seekLocal(want);
      if (stale()) return;
      if (jam.isPlaying && !engine.isPlayingLocally()) await engine.resumeLocal();
      else if (!jam.isPlaying && engine.isPlayingLocally()) await engine.pauseLocal();
    },
    [api],
  );

  const failed = useCallback(
    (err: unknown) => {
      if (isVersionConflict(err)) toast(tRef.current('jam.stateChanged'));
      void reload().then(() => {
        const jam = store.getState().jam;
        if (jam) void applyRoom(jam);
      });
    },
    [applyRoom, reload, store],
  );

  const advance = useCallback(
    async (jam: JamSnapshot) => {
      const first = jam.queue[0];
      if (!first) return;
      void engine.playJamTrack(first.track as Track, 0, true).catch(() => undefined);
      try {
        await endpoints.removeQueueItem(jam.id, first.id);
        accept(
          await endpoints.setState(jam.id, {
            trackId: first.trackId,
            positionMs: 0,
            isPlaying: true,
            expectedVersion: jam.version,
          }),
        );
      } catch (err) {
        failed(err);
      }
    },
    [accept, endpoints, failed],
  );

  const stopRoom = useCallback(
    async (jam: JamSnapshot, positionMs: number) => {
      store
        .getState()
        .setJam((cur) =>
          cur && cur.trackId === jam.trackId ? { ...cur, isPlaying: false, positionMs } : cur,
        );
      try {
        accept(
          await endpoints.setState(jam.id, {
            trackId: jam.trackId ?? undefined,
            positionMs,
            isPlaying: false,
            expectedVersion: jam.version,
          }),
        );
      } catch (err) {
        failed(err);
      }
    },
    [accept, endpoints, failed, store],
  );

  // ---- lifecycle: sync engine, drift loop, engine hooks -------------------------------------
  useEffect(() => {
    if (!jamId || status !== 'ready') {
      if (jamId && status === 'guest') store.getState().clear();
      return;
    }
    const sync = new JamSyncEngine(async () => (await endpoints.time()).now, {
      getPositionMs: engine.localPositionMs,
      isPlayingLocally: engine.isPlayingLocally,
      setRate: engine.setPlaybackRate,
      seekToMs: engine.seekLocal,
    });
    syncRef.current = sync;
    let cancelled = false;
    void sync.start().then(() => {
      if (cancelled) return;
      store.getState().setSynced(true);
      sync.startDriftCorrection(
        () => {
          const j = store.getState().jam;
          return j ? sync.computeTargetPositionMs(j.positionMs, j.isPlaying, j.updatedAt) : 0;
        },
        () => store.getState().jam?.isPlaying ?? false,
      );
    });
    if (!store.getState().jam) void reload();

    const run = async (intent: Parameters<typeof planControl>[0], ms?: number) => {
      const jam = store.getState().jam;
      if (!jam || store.getState().phase !== 'live') return;
      const ps = usePlayerStore.getState();
      const plan = planControl(
        intent,
        jam,
        {
          myId,
          localPlaying: ps.playing,
          localTrackId: ps.queue.current?.id,
          localPositionMs: ps.positionMs,
        },
        ms,
      );
      switch (plan.kind) {
        case 'blocked':
          toast(tRef.current('jam.onlyHost'));
          return;
        case 'toast':
          toast(tRef.current(plan.key));
          return;
        case 'noop':
          return;
        case 'resumeLocal':
          await applyRoom(jam);
          return;
        case 'advance':
          await advance(jam);
          return;
        case 'post': {
          if (plan.local === 'pause') await engine.pauseLocal();
          else if (plan.local === 'play' && ps.queue.current?.id === plan.body.trackId)
            await engine.resumeLocal();
          else if (plan.local === 'seek') await engine.seekLocal(plan.body.positionMs);
          try {
            accept(
              await endpoints.setState(jam.id, { ...plan.body, expectedVersion: jam.version }),
            );
          } catch (err) {
            failed(err);
          }
        }
      }
    };

    const ended = () => {
      const jam = store.getState().jam;
      if (!jam) return;
      const ps = usePlayerStore.getState();
      const plan = planEnded(jam, myId, ps.queue.current?.id, ps.durationMs);
      if (plan.kind === 'advance') void advance(jam);
      else if (plan.kind === 'stop') void stopRoom(jam, plan.positionMs);
      else if (plan.kind === 'wait') {
        setTimeout(() => {
          const cur = store.getState().jam;
          if (!cur || cur.version !== jam.version || cur.trackId !== jam.trackId) return;
          if (plan.thenAdvance) void advance(cur);
          else void stopRoom(cur, plan.positionMs);
        }, everyoneAdvanceDelayMs());
      }
    };

    engine.setJamHooks({ control: (i, ms) => void run(i, ms), ended });
    return () => {
      cancelled = true;
      sync.stop();
      syncRef.current = null;
      store.getState().setSynced(false);
      engine.setJamHooks(null);
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
    };
  }, [jamId, status, myId, endpoints, accept, advance, applyRoom, failed, reload, stopRoom, store]);

  // A finished room releases the transport but leaves the song paused on this device.
  useEffect(() => {
    if (phase === 'ended') {
      engine.setJamHooks(null);
      void engine.pauseLocal().catch(() => undefined);
    }
  }, [phase]);

  // ---- apply room state whenever the version or song changes ---------------------------------
  useEffect(() => {
    const jam = store.getState().jam;
    if (jam && synced && phase === 'live') void applyRoom(jam);
  }, [jamKey, synced, phase, applyRoom, store]);

  // ---- Realtime: one channel per jam -----------------------------------------------------
  const connection = useChannel({
    name: jamId && phase !== 'ended' ? `jam:${jamId}` : null,
    keepInBackground: () => usePlayerStore.getState().playing,
    setup: (channel) => {
      channel
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jams', filter: `id=eq.${jamId}` },
          (p) => {
            if (p.eventType === 'DELETE') return;
            const cur = store.getState().jam;
            if (!cur) return void scheduleReload();
            const next = applyJamRow(cur, p.new as JamRow);
            if (next === 'ended') return void store.getState().setPhase('ended');
            if (next !== cur) store.getState().setJam(next);
            if (next.trackId !== cur.trackId || (next.trackId && !next.currentTrack))
              scheduleReload();
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jam_queue', filter: `jam_id=eq.${jamId}` },
          scheduleReload,
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jam_members', filter: `jam_id=eq.${jamId}` },
          scheduleReload,
        );
    },
    onResync: () => {
      void reload();
      void syncRef.current?.syncClockOffset();
    },
  });
  useEffect(() => store.getState().setConnection(connection), [connection, store]);

  return null;
}
