/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    const name = normalizeUsername(username);
    const local = localUsernameHint(name);
    if (name === '') return setCheck({ state: 'idle', message: '' });
    if (local) return setCheck({ state: 'bad', message: local });
    if (status !== 'ready') return;
    setCheck({ state: 'checking', message: 'Checking…' });
    const timer = setTimeout(() => {
      api<UsernameAvailability>(`/api/usernames/${encodeURIComponent(name)}/available`)
        .then((r) => {
          if (r.yours) setCheck({ state: 'yours', message: `@${r.name} is yours` });
          else if (r.available) setCheck({ state: 'ok', message: `@${r.name} is available` });
          else setCheck({ state: 'bad', message: `@${r.name} is taken` });
        })
        .catch(() => setCheck({ state: 'idle', message: '' }));
    }, 300);
    return () => clearTimeout(timer);
  }, [username, status, api]);
