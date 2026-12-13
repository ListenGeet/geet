/* eslint-disable */
// @ts-nocheck
function pageTitle(pathname: string) {
  if (pathname === '/search') return 'Search';
  if (pathname === '/library') return 'Library';
  if (pathname.startsWith('/friends')) return 'Friends';
  if (pathname === '/assistant') return 'Ask Geet';
  if (pathname.startsWith('/artist/')) return 'Artist';
  if (pathname.startsWith('/t/')) return 'Song';
  if (pathname.startsWith('/u/')) return 'Profile';
  return pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') ?? 'Geet';
}
