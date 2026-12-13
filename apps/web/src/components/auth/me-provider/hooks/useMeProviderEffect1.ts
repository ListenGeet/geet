/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setMe(null);
      setStatus('guest');
      return;
    }
    void refresh();
  }, [isLoaded, isSignedIn, refresh]);
