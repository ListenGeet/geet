/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (status === 'ready') void loadData();
    else if (status === 'guest' || status === 'error') setDataLoading(false);
  }, [status, me?.username]);
