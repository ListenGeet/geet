/** Which tab the bottom nav highlights, and where the bar is hidden. */
export const TAB_HREFS = {
  index: '/',
  search: '/search',
  library: '/library',
  friends: '/friends',
  assistant: '/assistant',
} as const;

export type TabName = keyof typeof TAB_HREFS;

/** Full-screen flows that keep the whole height and handle the system insets themselves. */
const FULL_SCREEN = ['/player', '/sign-in', '/sso-callback', '/upload'];

export const hidesBottomNav = (pathname: string): boolean => FULL_SCREEN.includes(pathname);

export const isTabRoot = (pathname: string): boolean =>
  (Object.values(TAB_HREFS) as string[]).includes(pathname);

/** Detail pages keep the tab they were opened from; chats and profiles belong to Friends. */
export function activeTab(pathname: string, last: TabName): TabName {
  const own = (Object.keys(TAB_HREFS) as TabName[]).find((n) => TAB_HREFS[n] === pathname);
  if (own) return own;
  if (/^\/(chat|user)(\/|$)/.test(pathname)) return 'friends';
  return last;
}
