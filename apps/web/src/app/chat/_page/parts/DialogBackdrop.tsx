/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setFriendPickerOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="New message"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>New message</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setFriendPickerOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="friend-picker-list">
              {friends.length === 0 ? (
                <p className="empty-sub">No friends found. Add friends first.</p>
              ) : (
                friends.map((f) => {
                  const name = f.displayName ?? f.username ?? 'Friend';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className="friend-picker-row"
                      onClick={() => {
                        setFriendPickerOpen(false);
                        void startChatWith(f.id);
                      }}
                    >
                      {f.avatarUrl ? (
                        <img
                          src={f.avatarUrl}
                          alt=""
                          className="avatar-40"
                          width={40}
                          height={40}
                        />
                      ) : (
                        <div className="avatar-fallback-40">{name[0]?.toUpperCase()}</div>
                      )}
                      <div>
                        <strong>{name}</strong>
                        {f.username && <p>@{f.username}</p>}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
