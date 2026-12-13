/* eslint-disable */
// @ts-nocheck
  const handleSend = async () => {
    if (selectedIds.length === 0) return;
    setSending(true);
    setError('');

    try {
      await api('/api/suggestions', {
        method: 'POST',
        body: {
          toIds: selectedIds,
          trackId: track.id,
          note: note.trim() || undefined,
        },
      });
      trackEvent('song_shared');

      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Song suggested to friends.' }));
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send suggestions');
    } finally {
      setSending(false);
    }
  };
