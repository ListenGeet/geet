/* eslint-disable */
// @ts-nocheck
  const refresh = useCallback(
    async (force = false) => {
      if (status !== 'ready') return;
      try {
        const [p, f, h] = await Promise.all([
          cachedPageGet<{ items: Playlist[] }>(
            api,
            me?.username ?? 'account',
            '/api/playlists',
            60_000,
            force,
          ),
          cachedPageGet<{ items: { track_id: string; tracks: Track | null }[] }>(
            api,
            me?.username ?? 'account',
            '/api/favorites',
            60_000,
            force,
          ),
          cachedPageGet<{ items: HistoryItem[] }>(
            api,
            me?.username ?? 'account',
            '/api/history?limit=100',
            60_000,
            force,
          ),
        ]);
        setPlaylists(p.items);
        setFavourites(f.items);
        setHistory(h.items);
      } catch {
        setMessage('Could not refresh your library.');
      }
    },
    [api, me?.username, status],
  );
