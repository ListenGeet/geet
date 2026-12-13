/* eslint-disable */
// @ts-nocheck
  const handleUnblock = async (targetId: string) => {
    try {
      await api(`/api/blocks/${targetId}`, { method: 'DELETE' });
      await loadBlocked();
      setMessage('User unblocked.');
    } catch {
      setMessage('Could not unblock user.');
    }
  };
