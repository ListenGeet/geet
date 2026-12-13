/* eslint-disable */
// @ts-nocheck
  const saveUsername = () =>
    run(async () => {
      await api('/api/me/username', {
        method: 'PUT',
        body: { username: normalizeUsername(username) },
      });
      setStep(2);
    });
