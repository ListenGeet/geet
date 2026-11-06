import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { LOCALE_COOKIE, pickLocale } from './config';

// No locale in the URL: the choice lives in a cookie (set from Settings or the More sheet), so every link stays the same.
export default getRequestConfig(async () => {
  const locale = pickLocale(
    (await cookies()).get(LOCALE_COOKIE)?.value,
    (await headers()).get('accept-language'),
  );
  return { locale, messages: (await import(`../messages/${locale}.json`)).default };
});
