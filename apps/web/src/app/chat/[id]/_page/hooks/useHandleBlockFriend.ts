/* eslint-disable */
// @ts-nocheck
  const handleBlockFriend = async () => {
    if (!conversation?.participant) return;
    const name =
      conversation.participant.displayName ?? conversation.participant.username ?? 'user';
    if (!window.confirm(`Block ${name}? They won't be able to find or message you.`)) return;

    try {
      await api(`/api/blocks/${conversation.participant.id}`, { method: 'POST' });
      router.push('/friends');
    } catch {
      // ignore
    }
  };
