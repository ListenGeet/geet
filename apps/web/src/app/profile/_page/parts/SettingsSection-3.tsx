/* eslint-disable */
// @ts-nocheck
      <section className="settings-section">
        <h2>Notifications</h2>
        <label className="settings-row">
          <span>Enable Web Push notifications</span>
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={(e) => void handleTogglePush(e.target.checked)}
          />
        </label>
        {pushEnabled && (
          <div className="sub-settings-group" style={{ paddingLeft: 16 }}>
            <label className="settings-row">
              <span>Friend requests</span>
              <input
                type="checkbox"
                checked={pushPrefs.friend_requests}
                onChange={(e) =>
                  void savePushPreferences({ ...pushPrefs, friend_requests: e.target.checked })
                }
              />
            </label>
            <label className="settings-row">
              <span>Messages</span>
              <input
                type="checkbox"
                checked={pushPrefs.messages}
                onChange={(e) =>
                  void savePushPreferences({ ...pushPrefs, messages: e.target.checked })
                }
              />
            </label>
            <label className="settings-row">
              <span>Jam invites</span>
              <input
                type="checkbox"
                checked={pushPrefs.jams}
                onChange={(e) => void savePushPreferences({ ...pushPrefs, jams: e.target.checked })}
              />
            </label>
            <label className="settings-row">
              <span>Song suggestions</span>
              <input
                type="checkbox"
                checked={pushPrefs.suggestions}
                onChange={(e) =>
                  void savePushPreferences({ ...pushPrefs, suggestions: e.target.checked })
                }
              />
            </label>
          </div>
        )}
      </section>
