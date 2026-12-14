import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useSession } from '@/auth';
import { usePlayerStore } from '@/player/store';
import { useSocialApi } from './hooks';

/** Server keeps a listener "live" for 2 minutes after the last ping; it throttles to one write per 20 s. */
export const PRESENCE_HEARTBEAT_MS = 60_000;

/**
 * Publishes "Listening now" while a full song plays (signed in). Sends on song change, every
 * minute while playing, and `null` when playback stops. The server applies the person's
 * "Show what I'm listening to" setting, so nothing is filtered here.
 * (apps/web never calls /api/presence today; mobile is the first client to feed it.)
 */
export function PresenceBridge() {
  const { status } = useSession();
  const social = useSocialApi();
  const trackId = usePlayerStore((s) => s.queue.current?.id ?? null);
  const playing = usePlayerStore((s) => s.playing);
  const isPreview = usePlayerStore((s) => s.isPreview);
  const active = status === 'ready' && playing && !isPreview && !!trackId;
  const sentNull = useRef(true);

  useEffect(() => {
    if (!active) {
      if (!sentNull.current && status === 'ready') {
        sentNull.current = true;
        void social.presence(null).catch(() => undefined);
      }
      return;
    }
    const ping = () => {
      if (AppState.currentState !== 'active' && !usePlayerStore.getState().playing) return;
      sentNull.current = false;
      void social.presence(trackId).catch(() => undefined);
    };
    ping();
    const timer = setInterval(ping, PRESENCE_HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [active, trackId, status, social]);

  return null;
}
