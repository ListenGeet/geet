/* eslint-disable */
// @ts-nocheck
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
