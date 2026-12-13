/* eslint-disable */
// @ts-nocheck
  const handleAddFriend = async () => {
    if (sending || requestSent) return;
    setSending(true);
    try {
      await api('/api/friends/requests', {
        method: 'POST',
        body: { username: profile.username },
      });
      setRequestSent(true);
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Friend request sent.' }));
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent('geet:toast', {
          detail: err instanceof Error ? err.message : 'Could not send request',
        }),
      );
    } finally {
      setSending(false);
    }
  };
