/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') {
      void loadJam();
    }
  }, [jamId, status]);
