/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    try {
      setLanguage(localStorage.getItem('geet-home-language') ?? '');
    } catch {
      setLanguage('');
    }
    setLanguageReady(true);
  }, []);
