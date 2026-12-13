/* eslint-disable */
// @ts-nocheck
  const setLanguage = useCallback(
    (next: Language) => {
      setLanguageState(next);
      try {
        localStorage.setItem('geet-language', next);
      } catch {
        /* storage may be disabled */
      }
      document.documentElement.lang = next;
      if (me)
        void api('/api/me', { method: 'PATCH', body: { language: next } }).catch(() => undefined);
    },
    [api, me],
  );
