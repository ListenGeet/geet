/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!trackPickerOpen) return;
    if (pickerTab === 'favorites') {
      void api<{ items: Track[] }>('/api/favorites').then((d) => setFavorites(d.items ?? []));
    } else if (pickerTab === 'search' && searchQuery.trim()) {
      const timer = setTimeout(async () => {
        try {
          const res = await api<{ songs: Track[] }>(
            `/api/search?q=${encodeURIComponent(searchQuery)}`,
          );
          setSearchResults(res.songs ?? []);
        } catch {
          setSearchResults([]);
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [pickerTab, trackPickerOpen, searchQuery, api]);
