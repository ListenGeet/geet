/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    if (!languageReady) return;
    try {
      localStorage.setItem('geet-home-language', language);
    } catch {
      /* storage can be unavailable */
    }
  }, [language, languageReady]);
