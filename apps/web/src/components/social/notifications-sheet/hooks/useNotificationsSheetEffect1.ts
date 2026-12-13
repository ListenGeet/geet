/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void fetchNotifications();
    }
  }, [status, isOpen]);
