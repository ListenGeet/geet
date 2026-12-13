/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!languageReady || status === 'loading') return;
    if (initialData && language === '' && reload === 0 && !filterSelected) return;
    let active = true;
    setLoading(true);
    setError(false);
    (status === 'ready'
      ? api<HomeData>(`/api/home${language ? `?language=${encodeURIComponent(language)}` : ''}`)
      : callApi<HomeData>(`/api/home${language ? `?language=${encodeURIComponent(language)}` : ''}`)
    )
      .then((result) => {
        if (active) setData(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [api, filterSelected, initialData, language, languageReady, reload, status]);
