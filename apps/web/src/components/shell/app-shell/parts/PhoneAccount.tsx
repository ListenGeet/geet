/* eslint-disable */
// @ts-nocheck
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
