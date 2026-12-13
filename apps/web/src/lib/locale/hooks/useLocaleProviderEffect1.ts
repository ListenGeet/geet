/* eslint-disable */
// @ts-nocheck
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem('geet-language');
    } catch {
      /* storage may be disabled */
    }
    const available = ['en', 'pa', 'hi'];
    const preferred = navigator.language.toLowerCase().startsWith('pa')
      ? 'pa'
      : navigator.language.toLowerCase().startsWith('hi')
        ? 'hi'
        : 'en';
    const next = (me?.language ??
      (available.includes(saved ?? '') ? saved : preferred)) as Language;
    setLanguageState(next);
    document.documentElement.lang = next;
  }, [me?.language]);
