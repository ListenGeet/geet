/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready') return;

    retainRealtime();
    const rt = getRealtimeClient(getToken);

    if (rt) {
      const channel = rt
        .channel(`jam:${jamId}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jams', filter: `id=eq.${jamId}` },
          (payload) => {
            const updated = payload.new as {
              ended_at?: string | null;
              track_id: string | null;
              position_ms: number;
              is_playing: boolean;
              version: number;
              controls: 'host' | 'everyone';
              host_id: string;
              updated_at: string;
            };
            if (updated.ended_at) {
              setJamEnded(true);
            } else {
              setJam((prev) => {
                if (!prev) return null;
                return {
                  ...prev,
                  trackId: updated.track_id,
                  positionMs: updated.position_ms,
                  isPlaying: updated.is_playing,
                  version: updated.version,
                  controls: updated.controls,
                  hostId: updated.host_id,
                  updatedAt: updated.updated_at,
                };
              });
            }
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jam_queue', filter: `jam_id=eq.${jamId}` },
          () => {
            void loadJam();
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'jam_members', filter: `jam_id=eq.${jamId}` },
          () => {
            void loadJam();
          },
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') setReconnecting(false);
          else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') setReconnecting(true);
        });

      realtimeChannelRef.current = channel;
    }

    return () => {
      if (realtimeChannelRef.current) {
        realtimeChannelRef.current.unsubscribe();
        realtimeChannelRef.current = null;
      }
      releaseRealtime();
    };
  }, [jamId, status]);
