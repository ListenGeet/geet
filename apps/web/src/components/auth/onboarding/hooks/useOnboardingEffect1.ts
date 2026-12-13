/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (touched || username) return;
    const saved = me?.username;
    const guess =
      saved ??
      suggestUsername(
        user?.username ?? user?.fullName ?? user?.primaryEmailAddress?.emailAddress?.split('@')[0],
      );
    if (guess) setUsername(guess);
  }, [me, user, touched, username]);
