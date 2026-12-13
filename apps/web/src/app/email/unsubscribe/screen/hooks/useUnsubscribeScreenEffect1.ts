/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!token) {
      setState('error');
      return;
    }
    void callApi<{ valid: boolean; subscribed: boolean; canUndo: boolean }>(
      `/api/email/unsubscribe?t=${encodeURIComponent(token)}`,
    )
      .then((result) => {
        setCanUndo(result.canUndo);
        setState(result.subscribed ? 'confirm' : 'done');
      })
      .catch(() => setState('error'));
  }, [token]);
