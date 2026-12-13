/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const cleaned = query.trim();
    const browseMode = !cleaned && (!!browseFilter.language || !!browseFilter.genre);
    if (!cleaned && !browseMode) {
      setData(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => {
        setLoading(true);
        setError(false);
        const url = cleaned
          ? `/api/search?q=${encodeURIComponent(cleaned)}&type=${type}${browseFilter.language ? `&language=${encodeURIComponent(browseFilter.language)}` : ''}`
          : `/api/tracks?${new URLSearchParams(browseFilter).toString()}`;
        const request = cleaned
          ? callApi<SearchData>(url, { signal: controller.signal })
          : callApi<{ items: Track[] }>(url, { signal: controller.signal }).then((result) => ({
              top: result.items[0] ?? null,
              songs: result.items,
              artists: [],
            }));
        void request
          .then(setData)
          .catch((reason: unknown) => {
            if (!(reason instanceof DOMException && reason.name === 'AbortError')) setError(true);
          })
          .finally(() => setLoading(false));
      },
      cleaned ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, type, browseFilter]);
