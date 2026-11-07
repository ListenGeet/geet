import { useCallback, useMemo, useRef } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Track } from '../types';
import { invalidate } from '../query';

type Reason = 'ended' | 'switch' | 'hide';
type CurrentPlay = {
  id: string | null;
  listened: number;
  last: number | null;
  sent: number;
  pending: ((id: string) => void) | null;
};

export function usePlayTracking({
  signedIn,
  uid,
  sb,
}: {
  signedIn: boolean;
  uid: string | null;
  sb: SupabaseClient;
}) {
  const current = useRef<CurrentPlay | null>(null);
  const lastLogged = useRef<{ id: string; at: number } | null>(null);
  const config = useRef({ signedIn, uid, sb });
  config.current = { signedIn, uid, sb };

  const record = useCallback(
    (track: Track) => {
      const { signedIn: isSignedIn, uid: userId, sb: client } = config.current;
      if (!userId || !isSignedIn) return;
      const last = lastLogged.current;
      if (last && last.id === track.id && Date.now() - last.at < 30_000) return;
      lastLogged.current = { id: track.id, at: Date.now() };
      const play: CurrentPlay = { id: null, listened: 0, last: null, sent: -99, pending: null };
      current.current = play;
      client
        .from('play_history')
        .insert({ user_id: userId, track_id: track.id })
        .select('id')
        .single()
        .then(
          (result) => {
            play.id = (result.data?.id as string | undefined) ?? null;
            invalidate('history:', { refetch: false });
            if (play.id && play.pending) play.pending(play.id);
          },
          () => {},
        );
    },
    [],
  );

  const progress = useCallback((position: number) => {
    const play = current.current;
    if (!play) return;
    if (play.last !== null && position > play.last && position - play.last < 2) {
      play.listened += position - play.last;
    }
    play.last = position;
  }, []);

  const finish = useCallback((reason: Reason) => {
    const play = current.current;
    if (!play) return;
    const listened = Math.round(play.listened);
    if (reason === 'hide') {
      if (!play.id || listened - play.sent < 5) return;
      play.sent = listened;
    } else current.current = null;
    const send = (id: string) => {
      fetch('/api/recommendations/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, listened_s: listened, reason }),
        keepalive: true,
      }).catch(() => {});
    };
    if (play.id) send(play.id);
    else play.pending = send;
  }, []);

  return useMemo(() => ({ record, progress, finish }), [finish, progress, record]);
}
