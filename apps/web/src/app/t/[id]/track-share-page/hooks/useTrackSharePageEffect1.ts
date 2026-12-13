/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (initialTrack) return;
    let active = true;
    callApi<{ track: Track }>(`/api/tracks/${id}`)
      .then((result) => {
        if (active) setTrack(result.track);
      })
      .catch((reason: unknown) => {
        if (active) {
          setGone(reason instanceof Error && 'status' in reason && reason.status === 410);
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [id, initialTrack]);
