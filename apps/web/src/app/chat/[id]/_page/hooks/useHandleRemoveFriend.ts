/* eslint-disable */
// @ts-nocheck
  const handleRemoveFriend = async () => {
    if (!conversation?.participant) return;
    const name =
      conversation.participant.displayName ?? conversation.participant.username ?? 'friend';
    if (!window.confirm(`Remove ${name}?`)) return;

    try {
      await api(`/api/friends/${conversation.participant.id}`, { method: 'DELETE' });
      router.push('/friends');
    } catch {
      // ignore
    }
  };
