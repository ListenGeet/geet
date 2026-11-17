/** The app's navigation as data: one list drives the sidebar, the bottom bar and the More sheet. */
export type NavKey = 'home' | 'search' | 'library' | 'friends' | 'inbox' | 'assistant' | 'admin' | 'settings';
export type NavDef = { href: string; key: NavKey; guest?: boolean; adminOnly?: boolean };

// Sidebar sections, separated by hairlines: discover, your music, people, admin.
export const NAV_GROUPS: NavDef[][] = [
  [
    { href: '/', key: 'home', guest: true },
    { href: '/search', key: 'search', guest: true },
    { href: '/assistant', key: 'assistant' },
  ],
  [{ href: '/library', key: 'library' }],
  [
    { href: '/friends', key: 'friends' },
    { href: '/inbox', key: 'inbox' },
  ],
  [{ href: '/admin', key: 'admin', adminOnly: true }],
];

/** Pinned to the bottom of the sidebar, above the collapse button. Guests can open it too (language). */
export const SETTINGS_ITEM: NavDef = { href: '/settings', key: 'settings', guest: true };

/** Phones get one nav: this bottom bar. Everything else lives in the More sheet. */
export const BOTTOM_NAV: NavDef[] = [
  { href: '/', key: 'home', guest: true },
  { href: '/search', key: 'search', guest: true },
  { href: '/library', key: 'library' },
  { href: '/friends', key: 'friends' },
  { href: '/assistant', key: 'assistant' },
];

export const visibleGroups = (isAdmin: boolean): NavDef[][] =>
  NAV_GROUPS.map((g) => g.filter((i) => !i.adminOnly || isAdmin)).filter((g) => g.length > 0);

export const isActive = (path: string, href: string) =>
  href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);

// Sidebar width lives in a cookie (not localStorage) so the server renders the right width on first paint.
export const SIDEBAR_COOKIE = 'geet-sidebar';
export const SIDEBAR_WIDTH_COOKIE = 'geet-sidebar-width';
export const SIDEBAR_MIN_WIDTH = 220;
export const SIDEBAR_MAX_WIDTH = 380;
export const SIDEBAR_DEFAULT_WIDTH = 260;
export const sidebarCollapsedFrom = (cookieValue: string | undefined) => cookieValue === 'collapsed';
export const saveSidebar = (collapsed: boolean) => {
  document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? 'collapsed' : 'expanded'}; path=/; max-age=31536000; samesite=lax`;
};
export const sidebarWidthFrom = (cookieValue: string | undefined) => {
  if (!cookieValue || !/^\d+$/.test(cookieValue)) return SIDEBAR_DEFAULT_WIDTH;
  return Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, Number(cookieValue)));
};
export const saveSidebarWidth = (width: number) => {
  const bounded = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, Math.round(width)));
  document.cookie = `${SIDEBAR_WIDTH_COOKIE}=${bounded}; path=/; max-age=31536000; samesite=lax`;
};
