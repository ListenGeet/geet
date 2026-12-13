/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void api<{ items: { query: string }[] }>('/api/search/history')
        .then((result) => setRecent(result.items.map((item) => item.query)))
        .catch(() => undefined);
    } else {
      try {
        setRecent(JSON.parse(localStorage.getItem('geet-searches') ?? '[]').slice(0, 8));
      } catch {
        setRecent([]);
      }
    }
    void callApi<{ items: string[] }>('/api/browse/languages')
      .then((result) => {
        if (result.items.length) setLanguages(result.items);
      })
      .catch(() => undefined);
    void callApi<{ items: string[] }>('/api/browse/genres')
      .then((result) => setGenres(result.items))
      .catch(() => undefined);
  }, [api, status]);
