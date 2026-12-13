/* eslint-disable */
// @ts-nocheck
  const startJam = async () => {
    if (status !== 'ready') {
      router.push('/jam');
      return;
    }
    setJamStarting(true);
    try {
      const jam = await api<{ id: string }>('/api/jams', {
        method: 'POST',
        body: { trackId: player.track?.id },
      });
      router.push(`/jam/${jam.id}`);
    } catch {
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Could not start a jam.' }));
    } finally {
      setJamStarting(false);
    }
  };
