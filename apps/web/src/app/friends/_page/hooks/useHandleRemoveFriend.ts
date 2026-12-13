/* eslint-disable */
// @ts-nocheck
  const handleRemoveFriend = async (friendId: string, name: string) => {
    if (!window.confirm(`Remove ${name}?`)) return;
    try {
      await api(`/api/friends/${friendId}`, { method: 'DELETE' });
      await loadData(true);
    } catch {
      // ignore
    }
  };
