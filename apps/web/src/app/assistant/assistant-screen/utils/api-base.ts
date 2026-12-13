/* eslint-disable */
// @ts-nocheck
function apiBase() {
  if (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname)
  )
    return '';
  return (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
}
