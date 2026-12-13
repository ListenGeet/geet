/* eslint-disable */
// @ts-nocheck
  const handleLeaveJam = async () => {
    try {
      await api(`/api/jams/${jamId}/leave`, { method: 'POST' });
      router.push('/');
    } catch {
      // ignore
    }
  };
