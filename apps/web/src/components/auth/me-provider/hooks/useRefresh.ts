/* eslint-disable */
// @ts-nocheck
  const refresh = useCallback(async () => {
    try {
      setMe(await api<MeDto>('/api/me'));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [api]);
