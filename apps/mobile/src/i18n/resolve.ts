import { dictionaries, en, type StringKey } from './strings';

export type Language = 'en' | 'pa' | 'hi';
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', pa: 'ਪੰਜਾਬੀ', hi: 'हिन्दी' };
export const isLanguage = (v: unknown): v is Language => v === 'en' || v === 'pa' || v === 'hi';

/**
 * Same order as web LocaleProvider: the signed-in profile language, then the saved choice,
 * then the device locale (pa, hi, else en).
 */
export function pickLanguage(input: {
  profile?: string | null;
  saved?: string | null;
  device?: string | null;
}): Language {
  if (isLanguage(input.profile)) return input.profile;
  if (isLanguage(input.saved)) return input.saved;
  const d = (input.device ?? '').toLowerCase();
  if (d.startsWith('pa')) return 'pa';
  if (d.startsWith('hi')) return 'hi';
  return 'en';
}

/** Looks up a string, falls back to English, and fills {placeholders}. */
export function translate(
  language: Language,
  key: StringKey,
  vars?: Record<string, string | number>,
): string {
  const raw = (dictionaries[language] as Partial<Record<StringKey, string>>)[key] ?? en[key];
  return vars
    ? raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`))
    : raw;
}
