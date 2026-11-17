'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { LOCALES, LOCALE_NAMES, saveLocale, type Locale } from '@/i18n/config';

/** English / ਪੰਜਾਬੀ / हिन्दी. Saves the choice in a cookie and re-renders the page in that language. */
export default function LocaleSwitch({ className = '' }: { className?: string }) {
  const current = useLocale();
  const t = useTranslations('common');
  const router = useRouter();
  const choose = (l: Locale) => {
    if (l === current) return;
    saveLocale(l);
    router.refresh();
  };
  return (
    <div role="group" aria-label={t('language')} className={`flex gap-2 ${className}`}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === current}
          onClick={() => choose(l)}
          className={`min-h-11 flex-1 rounded-full px-4 text-sm font-bold transition ${l === current ? 'bg-white text-black' : 'bg-plum2 text-white hover:bg-[#2f2f2f]'}`}
        >
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
