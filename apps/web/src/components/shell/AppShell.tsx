'use client';

import { cdnAsset } from '@/lib/cdn';
import {
  ArrowLeft,
  ArrowRight,
  Books,
  Bell,
  ChatCircleDots,
  DiscordLogo,
  DownloadSimple,
  FacebookLogo,
  Heart,
  House,
  GithubLogo,
  Info,
  InstagramLogo,
  LinkedinLogo,
  MagnifyingGlass,
  UsersThree,
  RedditLogo,
  XLogo,
  YoutubeLogo,
} from '@phosphor-icons/react';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { socialProfiles } from '@/lib/social';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AccountMenu } from '@/components/auth/AccountMenu';
import { AndroidAppBanner } from '@/components/AndroidAppBanner';
import { Icon } from '@/components/Icon';
import { useMe } from '@/components/auth/MeProvider';
import { usePlayer } from '@/components/player/PlayerProvider';
import { useLocale, type Language } from '@/lib/locale';

const socialProfileIcons: Record<string, PhosphorIcon> = {
  Discord: DiscordLogo,
  Facebook: FacebookLogo,
  GitHub: GithubLogo,
  Instagram: InstagramLogo,
  LinkedIn: LinkedinLogo,
  Reddit: RedditLogo,
  X: XLogo,
  YouTube: YoutubeLogo,
};

function getSocialProfileIcon(label: string): PhosphorIcon {
  return socialProfileIcons[label] ?? ArrowRight;
}

const NotificationsSheet = dynamic(
  () =>
    import('@/components/social/NotificationsSheet').then((module) => module.NotificationsSheet),
  { ssr: false },
);
const PlayerChrome = dynamic(
  () => import('@/components/player/PlayerChrome').then((module) => module.PlayerChrome),
  { ssr: false },
);

const tabs = [
  { href: '/', key: 'home' as const, Icon: House },
  { href: '/search', key: 'search' as const, Icon: MagnifyingGlass },
  { href: '/library', key: 'library' as const, Icon: Books },
  { href: '/friends', key: 'friends' as const, Icon: UsersThree },
  { href: '/assistant', key: 'ask' as const, Icon: ChatCircleDots },
];

const ecosystemLinks = [
  { label: 'Status', href: 'https://status.listengeet.com' },
  { label: 'Developers', href: 'https://developers.listengeet.com' },
  { label: 'Documentation', href: 'https://docs.listengeet.com' },
];

function AskMark() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 5.5h16v11H11l-4.5 3v-3H4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 13v-3m4 4V8m4 5v-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function activePath(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function SearchControl({
  mobile = false,
  inputRef,
}: {
  mobile?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { api, status } = useMe();
  const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search);
  const [value, setValue] = useState(params?.get('q') ?? '');
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (pathname === '/search')
      setValue(new URLSearchParams(window.location.search).get('q') ?? '');
    const sync = (event: Event) => setValue((event as CustomEvent<string>).detail ?? '');
    window.addEventListener('geet:search-value', sync);
    return () => window.removeEventListener('geet:search-value', sync);
  }, [pathname]);
  const submit = (next: string) => {
    setValue(next);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const q = next.trim();
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    }, 250);
  };
  return (
    <label className={`shell-search ${mobile ? 'shell-search-mobile' : ''}`}>
      <Icon icon={MagnifyingGlass} size={20} />
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => submit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') submit('');
          if (event.key === 'Enter') {
            if (value.trim()) {
              if (status === 'guest') {
                try {
                  const recent = JSON.parse(
                    localStorage.getItem('geet-searches') ?? '[]',
                  ) as string[];
                  localStorage.setItem(
                    'geet-searches',
                    JSON.stringify(
                      [value.trim(), ...recent.filter((item) => item !== value.trim())].slice(0, 8),
                    ),
                  );
                } catch {
                  /* storage can be unavailable */
                }
              } else {
                void api('/api/search/history', {
                  method: 'POST',
                  body: { query: value.trim() },
                }).catch(() => undefined);
              }
            }
            router.push(value.trim() ? `/search?q=${encodeURIComponent(value.trim())}` : '/search');
          }
        }}
        id="header-search"
        name="q"
        placeholder="Songs, artists"
        aria-label="Search songs and artists"
      />
      {value ? (
        <button type="button" aria-label="Clear search" onClick={() => submit('')}>
          ×
        </button>
      ) : mobile ? null : (
        <kbd>/</kbd>
      )}
    </label>
  );
}

function AskTab({ active, label }: { active: boolean; label: string }) {
  return (
    <span className="tab-icon" aria-label={label}>
      <AskMark />
      {active ? <span className="active-tab-bar" /> : null}
    </span>
  );
}

function NavItems({
  mode,
  unreadFriends = 0,
  collapsed = false,
}: {
  mode: 'bottom' | 'rail' | 'side';
  unreadFriends?: number;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const { t } = useLocale();
  return (
    <nav className={`shell-nav shell-nav-${mode}`} aria-label="Main navigation">
      {tabs.map(({ href, key, Icon: Glyph }) => {
        const active = activePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            className={`nav-item ${active ? 'nav-active' : ''}`}
            aria-label={t(key)}
            aria-current={active ? 'page' : undefined}
            title={mode === 'side' && collapsed ? t(key) : undefined}
            onClick={(event) => {
              if (active && href === '/') {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            {key === 'ask' ? (
              <AskTab active={active} label={t(key)} />
            ) : (
              <span className="tab-icon">
                <Icon icon={Glyph} on={mode !== 'side' && active} />
                {key === 'friends' && unreadFriends > 0 ? (
                  <span className="nav-badge" aria-label={`${unreadFriends} unread`}>
                    {unreadFriends > 9 ? '9+' : unreadFriends}
                  </span>
                ) : null}
                {active ? <span className="active-tab-bar" /> : null}
              </span>
            )}
            <span className="nav-label">{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function LanguageSwitcher() {
  const { language, setLanguage } = useLocale();
  const options: { value: Language; label: string }[] = [
    { value: 'en', label: 'English' },
    { value: 'pa', label: 'ਪੰਜਾਬੀ' },
    { value: 'hi', label: 'हिन्दी' },
  ];
  return (
    <div className="language-switcher" role="group" aria-label="Language">
      {options.map((item) => (
        <button
          key={item.value}
          className={language === item.value ? 'language-current' : ''}
          type="button"
          aria-pressed={language === item.value}
          onClick={() => setLanguage(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function Footer() {
  const { t } = useLocale();
  const { me } = useMe();
  return (
    <footer className="site-footer">
      <div className="footer-columns">
        <div className="footer-brand">
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="ListenGeet"
            width={67}
            height={22}
          />
          <p>
            Music sounds <span>better together.</span>
          </p>
        </div>
        <div>
          <h2>Listen</h2>
          <Link href="/">Home</Link>
          <Link href="/search">Search</Link>
          <Link href="/new">New songs</Link>
          <Link href="/popular">Popular songs</Link>
          <Link href="/artists">Artists</Link>
          <Link href="/albums">Albums</Link>
          {me ? <Link href="/upload">Upload a song</Link> : null}
        </div>
        <div>
          <h2>Help</h2>
          <a href="https://docs.listengeet.com/faq" target="_blank" rel="noopener noreferrer">
            FAQ
          </a>
          <Link href="/copyright">Report a song</Link>
          <Link href="/copyright">Copyright and takedowns</Link>
          <a href="mailto:hello@listengeet.com">Contact</a>
        </div>
        <div>
          <h2>About and open source</h2>
          <Link href="/about">About ListenGeet</Link>
          <a href="https://github.com/ListenGeet/geet" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/copyright">Licence</Link>
        </div>
        <div>
          <h2 id="footer-ecosystem-title">ListenGeet Ecosystem</h2>
          <nav className="footer-platform-links" aria-labelledby="footer-ecosystem-title">
            {ecosystemLinks.map(({ label, href }) => (
              <a href={href} key={label} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            ))}
            <Link href="/download">Android App</Link>
          </nav>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 ListenGeet</span>
        <div className="footer-bottom-right">
          <nav className="footer-socials" aria-label="Social media">
            {socialProfiles.map(({ label, url }) => (
              <a
                className="footer-social-link"
                href={url}
                key={label}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
              >
                <Icon icon={getSocialProfileIcon(label)} size={20} />
              </a>
            ))}
          </nav>
          <LanguageSwitcher />
        </div>
      </div>
      <span className="sr-only">{t('home')}</span>
    </footer>
  );
}

function DesktopHeader({
  togglePanel,
  openNotifications,
  unreadNotifications = 0,
}: {
  togglePanel: () => void;
  openNotifications: () => void;
  unreadNotifications?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useMe();
  const player = usePlayer();
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const playerRef = useRef(player);
  playerRef.current = player;
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const current = playerRef.current;
      if (window.innerWidth < 1024) return;
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      )
        return;
      if (event.key === '/' && search.current) {
        event.preventDefault();
        search.current.focus();
      }
      if (event.key === '?') {
        event.preventDefault();
        setShortcutOpen(true);
      }
      if (event.code === 'Space') {
        event.preventDefault();
        void current.toggle();
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.shiftKey) void current.next();
        else current.seek(current.currentTime + 5);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.shiftKey) void current.previous();
        else current.seek(current.currentTime - 5);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        current.setVolume(current.volume + 0.05);
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        current.setVolume(current.volume - 0.05);
      }
      if (event.key.toLowerCase() === 'm') current.setVolume(current.muted ? 1 : 0);
      if (event.key.toLowerCase() === 'l' && !current.isSignedIn) current.openGate('favourite');
      if (event.key.toLowerCase() === 'q') {
        if (current.isSignedIn) current.showQueue(true);
        else current.openGate('playlist');
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  return (
    <>
      <header className="desktop-header">
        <button className="btn-icon header-history" aria-label="Back" onClick={() => router.back()}>
          <Icon icon={ArrowLeft} />
        </button>
        <button
          className="btn-icon header-history"
          aria-label="Forward"
          onClick={() => router.forward()}
        >
          <Icon icon={ArrowRight} />
        </button>
        <SearchControl inputRef={search} />
        <nav className="header-catalog-links" aria-label="Explore music">
          <Link href="/new" aria-current={pathname === '/new' ? 'page' : undefined}>
            New
          </Link>
          <Link href="/popular" aria-current={pathname === '/popular' ? 'page' : undefined}>
            Popular
          </Link>
          <Link href="/artists" aria-current={pathname === '/artists' ? 'page' : undefined}>
            Artists
          </Link>
          <Link href="/albums" aria-current={pathname === '/albums' ? 'page' : undefined}>
            Albums
          </Link>
        </nav>
        <div className="header-spacer" />
        {status === 'guest' ? (
          <div className="header-account-actions">
            <Link className="header-signin" href="/login">
              Sign up
            </Link>
            <Link className="btn btn-primary btn-sm" href="/login">
              Log in
            </Link>
          </div>
        ) : (
          <div className="header-account-actions">
            <button
              className="btn-icon header-bell-btn"
              aria-label="Notifications"
              onClick={openNotifications}
            >
              <Icon icon={Bell} />
              {unreadNotifications > 0 ? <span className="notification-dot" /> : null}
            </button>
            <AccountMenu />
          </div>
        )}
        <button
          className="btn-icon panel-toggle header-info"
          aria-label="Show information"
          title="Show information"
          onClick={togglePanel}
        >
          <Icon icon={Info} />
        </button>
      </header>
      {shortcutOpen ? (
        <div className="dialog-backdrop" onClick={() => setShortcutOpen(false)}>
          <section
            className="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="btn-icon dialog-close"
              aria-label="Close"
              onClick={() => setShortcutOpen(false)}
            >
              ×
            </button>
            <h2>Keyboard shortcuts</h2>
            <p>
              <kbd>Space</kbd> Play or pause
            </p>
            <p>
              <kbd>←</kbd> <kbd>→</kbd> Seek 5 seconds
            </p>
            <p>
              <kbd>Shift</kbd> + arrow Previous or next
            </p>
            <p>
              <kbd>M</kbd> Mute · <kbd>/</kbd> Search · <kbd>Q</kbd> Queue
            </p>
          </section>
        </div>
      ) : null}
    </>
  );
}

function RightPanel({
  tab,
  setTab,
  close,
}: {
  tab: string;
  setTab: (tab: string) => void;
  close: () => void;
}) {
  const player = usePlayer();
  return (
    <aside className="right-panel">
      <div className="right-panel-tabs">
        <button className={tab === 'now' ? 'right-tab-active' : ''} onClick={() => setTab('now')}>
          Now playing
        </button>
        <button
          className={tab === 'queue' ? 'right-tab-active' : ''}
          onClick={() => setTab('queue')}
        >
          Queue
        </button>
        <button
          className={tab === 'friends' ? 'right-tab-active' : ''}
          onClick={() => setTab('friends')}
        >
          Friends
        </button>
        <button className="btn-icon" aria-label="Close panel" onClick={close}>
          ×
        </button>
      </div>
      {tab === 'queue' ? (
        <div className="right-panel-content">
          <h2>Queue</h2>
          {player.track ? (
            <p>
              <img
                src={cdnAsset(player.track.coverUrl ?? '/illustrations/cover-fallback.svg')}
                alt=""
                width={48}
                height={48}
              />
              {player.track.title}
              <br />
              <span>{player.track.artist}</span>
            </p>
          ) : (
            <p>Play a song to see what's next.</p>
          )}
        </div>
      ) : tab === 'friends' ? (
        <div className="right-panel-content">
          <h2>Friends</h2>
          <p>Nobody's listening right now.</p>
        </div>
      ) : (
        <div className="right-panel-content">
          {player.track ? (
            <>
              <img
                src={cdnAsset(player.track.coverUrl ?? '/illustrations/cover-fallback.svg')}
                alt={`${player.track.album || player.track.title} cover`}
              />
              <h2>{player.track.title}</h2>
              <p>{player.track.artist}</p>
              <button className="btn-secondary" onClick={() => void player.showLyrics()}>
                Open lyrics
              </button>
            </>
          ) : (
            <p>Nothing is playing.</p>
          )}
        </div>
      )}
    </aside>
  );
}

function pageTitle(pathname: string) {
  if (pathname.startsWith('/song/')) return 'Song';
  if (pathname.startsWith('/album/')) return 'Album';
  if (pathname === '/search') return 'Search';
  if (pathname === '/new') return 'New songs';
  if (pathname === '/popular') return 'Popular songs';
  if (pathname === '/artists') return 'Artists';
  if (pathname === '/albums') return 'Albums';
  if (pathname === '/library') return 'Library';
  if (pathname.startsWith('/friends')) return 'Friends';
  if (pathname === '/assistant') return 'Ask ListenGeet';
  if (pathname.startsWith('/artist/')) return 'Artist';
  if (pathname.startsWith('/t/')) return 'Song';
  if (pathname.startsWith('/u/')) return 'Profile';
  return pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') ?? 'ListenGeet';
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState('now');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState('');
  const [offline, setOffline] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadSocial, setUnreadSocial] = useState(0);
  const { api, status } = useMe();
  const player = usePlayer();
  const bare =
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname === '/onboarding';
  const title = pageTitle(pathname);
  const showFooter =
    pathname === '/' ||
    pathname.startsWith('/t/') ||
    pathname.startsWith('/song/') ||
    pathname.startsWith('/artist/') ||
    pathname.startsWith('/album/') ||
    pathname.startsWith('/playlist/') ||
    pathname.startsWith('/u/') ||
    [
      '/about',
      '/albums',
      '/artists',
      '/download',
      '/new',
      '/popular',
      '/terms',
      '/privacy',
      '/copyright',
    ].includes(pathname);

  useEffect(() => {
    if (status !== 'ready') return;
    void api<{ unreadCount: number }>('/api/notifications')
      .then((d) => setUnreadNotifications(d.unreadCount ?? 0))
      .catch(() => undefined);
  }, [status, api]);

  useEffect(() => {
    if (status !== 'ready') return;
    const refreshSocialUnread = () => {
      void Promise.all([
        api<{ items: { unreadCount: number }[] }>('/api/conversations'),
        api<{ requests: unknown[] }>('/api/friends'),
      ])
        .then(([conversations, friends]) => {
          const messages = conversations.items.reduce((sum, item) => sum + item.unreadCount, 0);
          setUnreadSocial(messages + friends.requests.length);
        })
        .catch(() => undefined);
    };
    const refresh = () => refreshSocialUnread();
    refreshSocialUnread();
    window.addEventListener('geet:refresh-social-unread', refresh);
    return () => window.removeEventListener('geet:refresh-social-unread', refresh);
  }, [status, api]);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const connection = () => setOffline(!navigator.onLine);
    try {
      setPanelOpen(localStorage.getItem('geet-right-panel') === '1');
    } catch {
      /* storage can be unavailable */
    }
    const listen = () =>
      setPanelOpen((open) => {
        const next = !open;
        localStorage.setItem('geet-right-panel', next ? '1' : '0');
        return next;
      });
    const scroll = () => setScrolled(window.scrollY > 0);
    let toastTimer = 0;
    const showToast = (event: Event) => {
      setToast(String((event as CustomEvent<string>).detail ?? ''));
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setToast(''), 4000);
    };
    window.addEventListener('geet:right-panel-toggle', listen);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('geet:toast', showToast);
    return () => {
      window.removeEventListener('geet:right-panel-toggle', listen);
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('geet:toast', showToast);
      window.clearTimeout(toastTimer);
    };
  }, []);

  if (bare) return <>{children}</>;
  return (
    <div
      className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${
        scrolled ? 'has-scrolled' : ''
      } ${
        pathname === '/assistant' ? 'assistant-route' : ''
      } ${pathname.startsWith('/chat/') ? 'chat-thread-route' : ''}`}
    >
      <header className="phone-header">
        <Link href="/" aria-label="ListenGeet home">
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="ListenGeet"
            width={62}
            height={20}
          />
        </Link>
        <span className="phone-title">{pathname === '/' ? '' : title}</span>
        <div className="phone-account">
          {status === 'guest' ? (
            <>
              <Link className="phone-signin" href="/login">
                {t('signIn')}
              </Link>
              <Link className="btn btn-primary btn-sm" href="/signup">
                {t('signUp')}
              </Link>
            </>
          ) : (
            <>
              <button
                className="btn-icon header-bell-btn"
                aria-label="Notifications"
                onClick={() => setNotificationsOpen(true)}
              >
                <Icon icon={Bell} />
                {unreadNotifications > 0 ? <span className="notification-dot" /> : null}
              </button>
              <AccountMenu />
            </>
          )}
        </div>
      </header>
      <AndroidAppBanner />
      {offline ? (
        <div className="offline-banner" role="status">
          You’re offline · Downloads are available in Your Library
        </div>
      ) : null}
      <div className="tablet-rail">
        <Link className="rail-logo" href="/" aria-label="ListenGeet home">
          <img src={cdnAsset('/icons/icon-192.png')} alt="" width={40} height={40} />
        </Link>
        <NavItems mode="rail" unreadFriends={unreadSocial} />
        <div className="rail-account">
          <AccountMenu />
        </div>
      </div>
      <aside className="desktop-sidebar">
        <button
          className="sidebar-logo"
          type="button"
          aria-label={sidebarCollapsed ? 'Open sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Open sidebar' : 'Collapse sidebar'}
          aria-expanded={!sidebarCollapsed}
          onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
        >
          <span className="sidebar-logo-crop">
            <img
              src={cdnAsset(
                sidebarCollapsed ? '/icons/bw/icon-192.png' : '/brand/geet-wordmark-white.png',
              )}
              alt=""
              width={sidebarCollapsed ? 40 : 104}
              height={sidebarCollapsed ? 40 : 34}
            />
          </span>
          <svg
            className="sidebar-toggle-icon"
            width={36}
            height={36}
            viewBox="0 0 36 36"
            aria-hidden="true"
          >
            <rect
              x="11.5"
              y="11.5"
              width="13"
              height="13"
              rx="2"
              fill="none"
              stroke="currentColor"
            />
            <path d="M16 12v12" fill="none" stroke="currentColor" />
            <path
              d={sidebarCollapsed ? 'm20 16 2 2-2 2' : 'm21 16-2 2 2 2'}
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <NavItems mode="side" unreadFriends={unreadSocial} collapsed={sidebarCollapsed} />
        <div className="sidebar-library">
          <h2>Your library</h2>
          <Link href="/library">
            <Icon icon={Heart} size={16} />
            <span>Favourites</span>
          </Link>
          <Link href="/library">
            <Icon icon={DownloadSimple} size={16} />
            <span>Downloads</span>
          </Link>
        </div>
        <div className="sidebar-bottom">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <span>© 2026 ListenGeet</span>
        </div>
      </aside>
      <div className="shell-center">
        <DesktopHeader
          togglePanel={() => window.dispatchEvent(new Event('geet:right-panel-toggle'))}
          openNotifications={() => setNotificationsOpen(true)}
          unreadNotifications={unreadNotifications}
        />
        <div className="shell-columns">
          <main className="app-main">
            <div className="mobile-search-wrap">
              {pathname === '/search' ? <SearchControl mobile /> : null}
            </div>
            {children}
            {showFooter ? <Footer /> : null}
          </main>
          {panelOpen && (
            <RightPanel
              tab={panelTab}
              setTab={(next) => {
                setPanelTab(next);
                localStorage.setItem('geet-right-tab', next);
              }}
              close={() => setPanelOpen(false)}
            />
          )}
        </div>
      </div>
      {player.track ? <PlayerChrome /> : null}
      {!pathname.startsWith('/chat/') ? (
        <NavItems mode="bottom" unreadFriends={unreadSocial} />
      ) : null}
      {notificationsOpen ? (
        <NotificationsSheet
          isOpen
          onClose={() => setNotificationsOpen(false)}
          onUnreadChange={setUnreadNotifications}
        />
      ) : null}
      {toast ? (
        <div className="app-toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
