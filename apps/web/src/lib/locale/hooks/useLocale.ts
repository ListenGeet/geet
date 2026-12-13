/* eslint-disable */
// @ts-nocheck
export function useLocale() {
  const value = useContext(Context);
  if (!value) throw new Error('useLocale must be used inside LocaleProvider');
  return value;
}
