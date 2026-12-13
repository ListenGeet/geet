/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const raw = searchUsername.trim().replace(/^@/, '');
    if (!raw) {
      setUserPreview(null);
      setSearchStatus('');
      return;
    }

    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    setSearchingUser(true);

    debounceTimer.current = window.setTimeout(async () => {
      try {
        const profile = await api<{
          username: string;
          displayName: string | null;
          avatarUrl: string | null;
        }>(`/api/users/${encodeURIComponent(raw)}`);

        if (profile?.username) {
          setUserPreview({
            id: profile.username,
            username: profile.username,
            displayName: profile.displayName,
            avatarUrl: profile.avatarUrl,
          });
          setSearchStatus('');
        } else {
          setUserPreview(null);
          setSearchStatus('No one with that username.');
        }
      } catch {
        setUserPreview(null);
        setSearchStatus('No one with that username.');
      } finally {
        setSearchingUser(false);
      }
    }, 300);

    return () => {
      if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    };
  }, [searchUsername, api]);
