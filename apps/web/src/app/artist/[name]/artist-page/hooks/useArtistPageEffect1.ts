/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (initialData) return;
    let mounted = true;
    callApi<ArtistData>(`/api/artists/${encodeURIComponent(artistKey)}`)
      .then((value) => {
        if (mounted) setData(value);
      })
      .catch(() => {
        if (mounted) setError(true);
      });
    return () => {
      mounted = false;
    };
  }, [artistKey, initialData]);
