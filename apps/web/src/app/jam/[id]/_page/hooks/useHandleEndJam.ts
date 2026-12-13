/* eslint-disable */
// @ts-nocheck
  const handleEndJam = async () => {
    if (!window.confirm('End this jam for everyone?')) return;
    try {
      await api(`/api/jams/${jamId}/end`, { method: 'POST' });
      router.push('/');
    } catch {
      // ignore
    }
  };
