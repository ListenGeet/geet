/* eslint-disable */
// @ts-nocheck
  const handleToggleControls = async () => {
    if (!isHost || !jam) return;
    const nextMode = jam.controls === 'host' ? 'everyone' : 'host';
    try {
      const res = await api<JamSnapshot>(`/api/jams/${jamId}`, {
        method: 'PATCH',
        body: { controls: nextMode },
      });
      setJam(res);
      window.dispatchEvent(
        new CustomEvent('geet:toast', {
          detail: nextMode === 'everyone' ? 'Everyone controls playback' : 'Host controls playback',
        }),
      );
    } catch {
      // ignore
    }
  };
