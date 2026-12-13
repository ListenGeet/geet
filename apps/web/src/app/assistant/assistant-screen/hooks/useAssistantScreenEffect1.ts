/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status !== 'ready' || !historyKey) return;
    try {
      const saved = JSON.parse(localStorage.getItem(historyKey) ?? '[]') as Message[];
      if (Array.isArray(saved))
        setMessages(
          saved
            .filter(
              (item) =>
                item &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.content === 'string',
            )
            .slice(-20),
        );
    } catch {
      try {
        localStorage.removeItem(historyKey);
      } catch {
        /* storage may be unavailable */
      }
    }
  }, [historyKey, status]);
