/* eslint-disable */
// @ts-nocheck
  const saveLanguages = () =>
    run(async () => {
      if (languages.length)
        await api('/api/me', { method: 'PATCH', body: { musicLanguages: languages } });
      setStep(3);
    });
