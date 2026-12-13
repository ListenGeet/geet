/* eslint-disable */
// @ts-nocheck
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
