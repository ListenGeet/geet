/* eslint-disable */
// @ts-nocheck
  const handleInviteFriend = async (friendId: string) => {
    try {
      await api(`/api/jams/${jamId}/invite`, {
        method: 'POST',
        body: { toIds: [friendId] },
      });
      setInvitedIds((prev) => [...prev, friendId]);
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Invitation sent.' }));
    } catch {
      // ignore
    }
  };
