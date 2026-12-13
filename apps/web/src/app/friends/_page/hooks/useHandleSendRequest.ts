/* eslint-disable */
// @ts-nocheck
  const handleSendRequest = async () => {
    if (!searchUsername.trim()) return;
    setSendingRequest(true);
    try {
      await api('/api/friends/requests', {
        method: 'POST',
        body: { username: searchUsername.trim().replace(/^@/, '') },
      });
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Friend request sent.' }));
      setSearchUsername('');
      setUserPreview(null);
      setAddFriendOpen(false);
      await loadData(true);
    } catch (err) {
      window.dispatchEvent(
        new CustomEvent('geet:toast', {
          detail: err instanceof Error ? err.message : 'Could not send request',
        }),
      );
    } finally {
      setSendingRequest(false);
    }
  };
