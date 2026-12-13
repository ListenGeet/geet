/* eslint-disable */
// @ts-nocheck
  const handleStartJam = async () => {
    setLoading(true);
    setError('');
    try {
      const jam = await api<{ id: string }>('/api/jams', {
        method: 'POST',
        body: { trackId: player.track?.id },
      });
      trackEvent('jam_started');
      router.push(`/jam/${jam.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create jam');
      setLoading(false);
    }
  };
