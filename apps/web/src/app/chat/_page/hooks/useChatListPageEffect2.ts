/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready') return;
    retainRealtime();
    const realtime = getRealtimeClient(getToken);
    const channel = realtime
      ?.channel('chat-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        void loadConversations().catch(() => undefined);
      })
      .subscribe();
    return () => {
      if (channel) void channel.unsubscribe();
      releaseRealtime();
    };
  }, [status, getToken, loadConversations]);
