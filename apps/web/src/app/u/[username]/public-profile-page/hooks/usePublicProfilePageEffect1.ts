/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    let active = true;
    callApi<PublicProfile>(`/api/users/${encodeURIComponent(username)}`)
      .then((value) => {
        if (active) setProfile(value);
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
    };
  }, [username]);
