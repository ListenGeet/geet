/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (step !== 3 || status !== 'ready') return;
    const query = languages.length ? `?languages=${languages.join(',')}` : '';
    api<{ items: { artist: string; artistKey: string }[] }>(`/api/artists/top${query}`)
      .then((r) => setArtists(r.items))
      .catch(() => setArtists([]));
  }, [step, languages, status, api]);
