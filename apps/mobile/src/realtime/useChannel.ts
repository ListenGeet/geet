import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { useSession } from '@/auth';
import { releaseRealtime, retainRealtime } from './client';

export type ChannelStatus = 'off' | 'connecting' | 'live' | 'reconnecting';

interface Options {
  /** Channel name, e.g. `chat:<conversationId>`. Null or `enabled: false` means no channel. */
  name: string | null;
  enabled?: boolean;
  /** Attach `.on(...)` listeners. Called with a fresh channel before it subscribes. */
  setup: (channel: RealtimeChannel, client: SupabaseClient) => void;
  /**
   * Called on every re-subscribe after the first (network drop, return from background):
   * events were missed, so reload from the API.
   */
  onResync?: () => void;
  /** Keep the channel while the app is in the background (jam rooms that are playing). */
  keepInBackground?: boolean | (() => boolean);
  /** Handed the live channel so the screen can `send` broadcasts (typing). */
  onChannel?: (channel: RealtimeChannel | null) => void;
}

/**
 * Subscribes to one Realtime channel for as long as the screen is mounted and the app is in the
 * foreground (docs: close channels on unmount and on background). Re-subscribes on foreground
 * and calls `onResync` so the screen refetches whatever it missed.
 */
export function useChannel(opts: Options): ChannelStatus {
  const { getToken, status: session } = useSession();
  const [status, setStatus] = useState<ChannelStatus>('off');
  const latest = useRef(opts);
  latest.current = opts;
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setForeground(true);
      else {
        const keep = latest.current.keepInBackground;
        setForeground(typeof keep === 'function' ? keep() : !!keep);
      }
    });
    return () => sub.remove();
  }, []);

  const enabled = opts.enabled !== false && !!opts.name && session === 'ready' && foreground;
  const name = opts.name;
  useEffect(() => {
    if (!enabled || !name) {
      setStatus('off');
      return;
    }
    const client = retainRealtime(getToken);
    if (!client) {
      setStatus('off');
      releaseRealtime();
      return;
    }
    setStatus('connecting');
    const channel = client.channel(name);
    latest.current.setup(channel, client);
    let everLive = false;
    channel.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        setStatus('live');
        if (everLive) latest.current.onResync?.();
        everLive = true;
      } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') {
        setStatus('reconnecting');
      }
    });
    latest.current.onChannel?.(channel);
    return () => {
      latest.current.onChannel?.(null);
      void client.removeChannel(channel);
      releaseRealtime();
    };
  }, [enabled, name, getToken]);

  // Coming back from background re-creates the channel (effect above), which is a resync too.
  const wasForeground = useRef(foreground);
  useEffect(() => {
    if (foreground && !wasForeground.current) latest.current.onResync?.();
    wasForeground.current = foreground;
  }, [foreground]);

  return status;
}
