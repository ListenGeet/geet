/* eslint-disable */
// @ts-nocheck
  const finish = (withChoices: boolean) =>
    run(async () => {
      const body = withChoices
        ? { favouriteArtists: picked, emailNews: news, onboarded: true }
        : { onboarded: true };
      setMe(await api('/api/me', { method: 'PATCH', body }));
      router.replace('/');
    });
