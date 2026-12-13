/* eslint-disable */
// @ts-nocheck
const base = () => {
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  )
    return '';
  return (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/$/, '');
};
