/* eslint-disable */
// @ts-nocheck
  const loadConversations = useCallback(async () => {
    const data = await api<{ items: ConversationItem[] }>('/api/conversations');
    setConversations(data.items ?? []);
    window.dispatchEvent(new Event('geet:refresh-social-unread'));
  }, [api]);
