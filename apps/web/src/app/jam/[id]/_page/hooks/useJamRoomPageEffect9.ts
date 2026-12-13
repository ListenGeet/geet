/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!addSongSheetOpen) return;
    const query = searchSongQuery.trim();
    if (!query) {
      let active = true;
      setSearchSongResults([]);
      void api<{ items: Track[] }>('/api/tracks?sort=popular&limit=8')
        .then((res) => {
          if (active) setSearchSongResults(res.items ?? []);
        })
        .catch(() => {
          if (active) setSearchSongResults([]);
        });
      return () => {
        active = false;
      };
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api<{ songs: Track[] }>(`/api/search?q=${encodeURIComponent(query)}`);
        setSearchSongResults(res.songs ?? []);
      } catch {
        setSearchSongResults([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchSongQuery, addSongSheetOpen, api]);
