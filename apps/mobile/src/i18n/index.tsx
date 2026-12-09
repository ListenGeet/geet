import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getLocales } from 'expo-localization';
import { prefs } from '@/lib/prefs';
import { isLanguage, pickLanguage, translate, type Language } from './resolve';
import type { StringKey } from './strings';

export type { Language, StringKey };
export { LANGUAGE_NAMES } from './resolve';

interface LocaleState {
  language: Language;
  /** Sets the UI language locally. The caller also PATCHes /api/me when signed in. */
  setLanguage: (language: Language) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
}

const Context = createContext<LocaleState | null>(null);
const KEY = 'geet-language';

export function LocaleProvider({
  profileLanguage,
  children,
}: {
  profileLanguage?: string | null;
  children: ReactNode;
}) {
  const device = getLocales()[0]?.languageCode ?? 'en';
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    void prefs.get(KEY).then(setSaved);
  }, []);
  const language = pickLanguage({ profile: profileLanguage, saved, device });
  const setLanguage = useCallback((next: Language) => {
    if (!isLanguage(next)) return;
    setSaved(next);
    void prefs.set(KEY, next);
  }, []);
  const value = useMemo<LocaleState>(
    () => ({ language, setLanguage, t: (key, vars) => translate(language, key, vars) }),
    [language, setLanguage],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLocale(): LocaleState {
  const v = useContext(Context);
  if (!v) throw new Error('useLocale must be used inside LocaleProvider');
  return v;
}
