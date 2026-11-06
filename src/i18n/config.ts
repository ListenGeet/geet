export const LOCALES = ['en', 'pa', 'hi'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'geet-locale';
/** Each language in its own script, so people can find theirs whatever the current UI language is. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', pa: 'ਪੰਜਾਬੀ', hi: 'हिन्दी' };

export const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && (LOCALES as readonly string[]).includes(v);

/** The saved choice wins; otherwise the first supported language in Accept-Language (by q); otherwise English. */
export function pickLocale(cookie: string | undefined, acceptLanguage: string | null | undefined): Locale {
  if (isLocale(cookie)) return cookie;
  const prefs = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';');
      const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const q = qParam ? Number(qParam.slice(2)) : 1;
      return { base: tag.trim().toLowerCase().split('-')[0], q: Number.isFinite(q) ? q : 0 };
    })
    .filter((p) => p.base && p.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const p of prefs) if (isLocale(p.base)) return p.base;
  return DEFAULT_LOCALE;
}

/** Browser side: remember the choice for a year. The server reads it on the next request, so no flash of the wrong language. */
export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
