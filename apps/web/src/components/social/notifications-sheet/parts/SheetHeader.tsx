/* eslint-disable */
// @ts-nocheck
        <div className="sheet-header notifications-header">
          <div className="notifications-heading-copy">
            <span className="social-page-eyebrow">YOUR INBOX</span>
            <h2>Notifications</h2>
            <p>
              {unreadCount
                ? `${unreadCount} new update${unreadCount === 1 ? '' : 's'}`
                : 'You’re all caught up.'}
            </p>
          </div>
          <div className="sheet-header-actions">
            <button
              type="button"
              className="btn-text"
              onClick={markAllRead}
              disabled={!unreadCount}
            >
              Mark all read
            </button>
            <button type="button" className="btn-icon" aria-label="Close" onClick={onClose}>
              ×
            </button>
          </div>
        </div>
