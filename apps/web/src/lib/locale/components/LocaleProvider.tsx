/* eslint-disable */
// @ts-nocheck
export function LocaleProvider({ children }: { children: ReactNode }) {
  const { me, api } = useMe();
  const [language, setLanguageState] = useState<Language>('en');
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
  const value = useMemo(
    () => ({ language, setLanguage, t: (key: Key) => copy[language][key] }),
    [language, setLanguage],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
