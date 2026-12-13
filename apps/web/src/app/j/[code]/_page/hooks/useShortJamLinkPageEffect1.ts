/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void api<{ id: string }>('/api/jams/join', {
        method: 'POST',
        body: { code: code.toUpperCase() },
      })
        .then((res) => router.replace(`/jam/${res.id}`))
        .catch((err) => setError(err instanceof Error ? err.message : 'Could not join jam'));
    }
  }, [code, status, api, router]);
