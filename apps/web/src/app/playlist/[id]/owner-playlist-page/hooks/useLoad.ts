/* eslint-disable */
// @ts-nocheck
  const load = useCallback(async () => {
    try {
      const result = await api<{ items: Playlist[] }>('/api/playlists');
      const match = result.items.find((item) => item.id === id);
      if (!match) {
        setPlaylist(null);
        return;
      }
      setPlaylist(match);
      setRows([...(match.playlist_tracks ?? [])].sort((a, b) => a.position - b.position));
    } catch {
      setMessage('Could not load this playlist.');
    }
  }, [api, id]);
