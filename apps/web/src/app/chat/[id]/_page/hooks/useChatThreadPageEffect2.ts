/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready') return;

    retainRealtime();
    const rt = getRealtimeClient(getToken);

    if (rt) {
      const channel = rt
        .channel(`chat:${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newMsg = payload.new as ChatMessageItem;
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
              });
              // Mark read if not sent by me
              if (newMsg.senderId !== me?.id) {
                void api(`/api/conversations/${conversationId}/read`, { method: 'POST' });
              }
              setTimeout(() => scrollToBottom(), 50);
            } else if (payload.eventType === 'UPDATE') {
              const updated = payload.new as ChatMessageItem;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === updated.id
                    ? {
                        ...m,
                        deletedAt: updated.deletedAt ?? m.deletedAt,
                        body: updated.deletedAt ? 'Message deleted' : m.body,
                      }
                    : m,
                ),
              );
            }
          },
        )
        .on('broadcast', { event: 'typing' }, (payload) => {
          if (payload.payload?.senderId !== me?.id) {
            setIsTypingRemote(true);
            if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = window.setTimeout(() => setIsTypingRemote(false), 2500);
          }
        })
        .subscribe();

      realtimeChannelRef.current = channel;
    }

    return () => {
      if (realtimeChannelRef.current) {
        realtimeChannelRef.current.unsubscribe();
        realtimeChannelRef.current = null;
      }
      releaseRealtime();
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId, status, me?.id]);
