/* eslint-disable */
// @ts-nocheck
  const loadThread = async () => {
    if (status !== 'ready') return;
    try {
      const [msgData, convsData] = await Promise.all([
        api<{ items: ChatMessageItem[]; otherReadAt: string | null }>(
          `/api/conversations/${conversationId}/messages`,
        ),
        api<{ items: ConversationItem[] }>('/api/conversations'),
      ]);

      setMessages(msgData.items ?? []);
      setOtherReadAt(msgData.otherReadAt);

      const conv = convsData.items?.find((c) => c.id === conversationId) ?? null;
      setConversation(conv);

      // Mark conversation read
      void api(`/api/conversations/${conversationId}/read`, { method: 'POST' });
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setTimeout(() => scrollToBottom('auto'), 50);
    }
  };
