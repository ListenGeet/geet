/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || me?.role !== 'admin') return;
    let active = true;
    setBusy(true);
    setError('');
    void api<Record<string, unknown>>(`/api/admin/${tab}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not load this admin page.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [api, me?.role, refresh, status, tab]);
