/* eslint-disable */
// @ts-nocheck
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
        <div className="header-spacer" />
        {status === 'guest' ? (
          <>
            <Link className="header-signin" href="/sign-in">
              Sign up
            </Link>
            <Link className="btn btn-primary btn-sm" href="/sign-in">
              Log in
            </Link>
          </>
        ) : (
          <>
            <button
              className="btn-icon header-bell-btn"
              aria-label="Notifications"
              onClick={openNotifications}
            >
              <Icon icon={Bell} />
              {unreadNotifications > 0 ? <span className="notification-dot" /> : null}
            </button>
            <AccountMenu />
          </>
        )}
        <button
          className="btn-icon panel-toggle"
          aria-label="Show information"
          onClick={togglePanel}
        >
          <Icon icon={Info} />
        </button>
      </header>
