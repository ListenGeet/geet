/* eslint-disable */
// @ts-nocheck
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
