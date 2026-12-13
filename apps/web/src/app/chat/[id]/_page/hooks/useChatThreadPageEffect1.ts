/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void loadThread();
    }
  }, [conversationId, status]);
