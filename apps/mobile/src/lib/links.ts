/**
 * Maps a listengeet.com web path to an in-app route (doc "Deep links"). Used for deep links,
 * promo banner links and share URLs. Returns null for paths the app does not own.
 */
export const WEB_ORIGIN = 'https://listengeet.com';

export type AppHref = string;

export function routeForWebPath(input: string): AppHref | null {
  let path = input.trim();
  if (/^https?:\/\//i.test(path)) {
    try {
      const u = new URL(path);
      if (!/(^|\.)listengeet\.com$/i.test(u.hostname)) return null;
      path = u.pathname + u.search;
    } catch {
      return null;
    }
  }
  if (path.startsWith('geet://')) path = '/' + path.slice('geet://'.length);
  const [pathname = '', search = ''] = path.split('?');
  const seg = pathname.split('/').filter(Boolean);
  const first = seg[0];
  const rest = seg[1];
  if (!first) return '/';
  const enc = (v: string) => encodeURIComponent(decodeURIComponent(v));
  switch (first) {
    case 't':
    case 'song':
      return rest ? `/track/${enc(rest)}` : null;
    case 'j':
      return rest ? `/jam/join/${enc(rest)}` : null;
    case 'u':
      return rest ? `/user/${enc(rest)}` : null;
    case 'playlist':
      return rest ? `/playlist/${enc(rest)}` : null;
    case 'artist':
      return rest ? `/artist/${enc(rest)}` : null;
    case 'album':
      return rest ? `/album/${enc(rest)}` : null;
    case 'search':
      return search ? `/search?${search}` : '/search';
    case 'library':
      return '/library';
    case 'friends':
      // Push links use `/friends?tab=requests`; the Friends screen reads `tab`.
      return search ? `/friends?${search}` : '/friends';
    case 'chat':
      return rest ? `/chat/${enc(rest)}` : '/chat';
    case 'notifications':
      return '/notifications';
    case 'about':
    case 'privacy':
    case 'terms':
    case 'copyright':
      return `/${first}`;
    case 'assistant':
      return '/assistant';
    default:
      return null;
  }
}

/** Share URLs are the same web URLs the web app produces. */
export const shareUrl = {
  track: (id: string) => `${WEB_ORIGIN}/t/${id}`,
  artist: (id: string) => `${WEB_ORIGIN}/artist/${encodeURIComponent(id)}`,
  playlist: (id: string) => `${WEB_ORIGIN}/playlist/${id}`,
  album: (slug: string) => `${WEB_ORIGIN}/album/${encodeURIComponent(slug)}`,
  user: (username: string) => `${WEB_ORIGIN}/u/${encodeURIComponent(username)}`,
  jam: (code: string) => `${WEB_ORIGIN}/j/${code}`,
};

/**
 * `geet://sso-callback?rotating_token_nonce=...&created_session_id=...` (the Google sign-in return
 * link) becomes the in-app `/sso-callback?...` route. Returns null for any other link.
 */
export function ssoCallbackPath(input: string): string | null {
  const m = /^(?:geet:\/\/|\/)?sso-callback(\?.*)?$/i.exec(input.trim());
  return m ? `/sso-callback${m[1] ?? ''}` : null;
}
