/* eslint-disable */
// @ts-nocheck
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useLocale();
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelTab, setPanelTab] = useState('now');
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState('');
  const [offline, setOffline] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadSocial, setUnreadSocial] = useState(0);
  const { api, status } = useMe();
  const player = usePlayer();
  const bare =
    pathname.startsWith('/sign-in') ||
    pathname.startsWith('/sign-up') ||
    pathname === '/onboarding';
  const adminPage = pathname.startsWith('/admin');
  const title = pageTitle(pathname);
  const showFooter =
    pathname === '/' ||
    pathname.startsWith('/t/') ||
    pathname.startsWith('/u/') ||
    ['/terms', '/privacy', '/copyright'].includes(pathname);

  useEffect(() => {
    if (status !== 'ready' || adminPage) return;
    void api<{ unreadCount: number }>('/api/notifications')
      .then((d) => setUnreadNotifications(d.unreadCount ?? 0))
      .catch(() => undefined);
  }, [adminPage, status, api]);

  useEffect(() => {
    if (status !== 'ready' || adminPage) return;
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
  }, [adminPage, status, api]);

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
  if (adminPage)
    return (
      <div className="admin-app">
        <header className="admin-shell-header">
          <div>
            <img
              src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
              alt="Geet"
              width={62}
              height={20}
            />
            <span>Admin</span>
          </div>
          <Link href="/">Back to Geet</Link>
        </header>
        {children}
      </div>
    );
  return (
    <div
      className={`app-shell ${scrolled ? 'has-scrolled' : ''} ${
        pathname === '/assistant' ? 'assistant-route' : ''
      } ${pathname.startsWith('/chat/') ? 'chat-thread-route' : ''}`}
    >
      <header className="phone-header">
        <Link href="/" aria-label="Geet home">
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="Geet"
            width={62}
            height={20}
          />
        </Link>
        <span className="phone-title">{pathname === '/' ? '' : title}</span>
        <div className="phone-account">
          {status === 'guest' ? (
            <>
              <Link className="phone-signin" href="/sign-in">
                {t('signIn')}
              </Link>
              <Link className="btn btn-primary btn-sm" href="/sign-up">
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
      {offline ? (
        <div className="offline-banner" role="status">
          You’re offline · Downloads are available in Your Library
        </div>
      ) : null}
      <div className="tablet-rail">
        <Link className="rail-logo" href="/" aria-label="Geet home">
          <img src={cdnAsset('/icons/icon-192.png')} alt="" width={40} height={40} />
        </Link>
        <NavItems mode="rail" unreadFriends={unreadSocial} />
        <div className="rail-account">
          <AccountMenu />
        </div>
      </div>
      <aside className="desktop-sidebar">
        <Link className="sidebar-logo" href="/">
          <img src={cdnAsset('/brand/geet-wordmark-white.png')} alt="Geet" width={92} height={30} />
        </Link>
        <NavItems mode="side" unreadFriends={unreadSocial} />
        <div className="sidebar-library">
          <h2>Your library</h2>
          <Link href="/library">Favourites</Link>
          <Link href="/library">Downloads</Link>
        </div>
        <div className="sidebar-bottom">
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <span>© 2026 Geet</span>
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
