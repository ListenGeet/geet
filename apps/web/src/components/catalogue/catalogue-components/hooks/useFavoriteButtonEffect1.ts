/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || !me) return;
    let active = true;
    if (favoriteCache.profileId !== me.id) {
      favoriteCache.profileId = me.id;
      favoriteCache.ids = null;
      favoriteCache.pending = null;
    }
    const load = favoriteCache.ids
      ? Promise.resolve(favoriteCache.ids)
      : (favoriteCache.pending ??= api<{ items: { track_id: string }[] }>('/api/favorites').then(
          ({ items }) => {
            const ids = new Set(items.map((item) => item.track_id));
            favoriteCache.ids = ids;
            return ids;
          },
        ));
    void load
      .then((ids) => {
        if (active) {
          setSaved(ids.has(track.id));
          setKnown(true);
        }
      })
      .catch(() => undefined);
    const changed = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; saved: boolean }>).detail;
      if (detail?.id === track.id) setSaved(detail.saved);
    };
    window.addEventListener('geet:favorite-change', changed);
    return () => {
      active = false;
      window.removeEventListener('geet:favorite-change', changed);
    };
  }, [api, me, status, track.id]);
