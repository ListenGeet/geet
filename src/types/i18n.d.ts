import type en from '../messages/en.json';
import type { Locale } from '../i18n/config';

// Makes t('nav.home') type-checked: a missing or misspelt key fails `npm run typecheck`.
declare module 'next-intl' {
  interface AppConfig {
    Messages: typeof en;
    Locale: Locale;
  }
}
