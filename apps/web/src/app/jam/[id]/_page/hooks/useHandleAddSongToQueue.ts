/* eslint-disable */
// @ts-nocheck
  const handleAddSongToQueue = async (track: Track) => {
    try {
      await api(`/api/jams/${jamId}/queue`, {
        method: 'POST',
        body: { trackId: track.id },
      });
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Added to the jam.' }));
      setAddSongSheetOpen(false);
      void loadJam();
    } catch {
      // ignore
    }
  };
