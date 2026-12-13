/* eslint-disable */
// @ts-nocheck
  const handleStartJam = async () => {
    try {
      const jam = await api<{ id: string; code: string }>('/api/jams', {
        method: 'POST',
        body: { trackId: player.track?.id },
      });

      // Send jam card message in thread
      await api(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: { kind: 'jam', jamId: jam.id },
      });

      router.push(`/jam/${jam.id}`);
    } catch {
      // ignore
    }
  };
