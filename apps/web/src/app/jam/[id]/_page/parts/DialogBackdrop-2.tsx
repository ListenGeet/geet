/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setInviteSheetOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Invite friends"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>Invite friends</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setInviteSheetOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="action-row" style={{ marginBottom: 16 }}>
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/j/${jam.code}`;
                  if (navigator.share) {
                    void navigator.share({
                      title: 'Geet Jam',
                      text: `Listen with me on Geet: code ${jam.code}`,
                      url: shareUrl,
                    });
                  } else {
                    void navigator.clipboard.writeText(shareUrl);
                    window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Link copied.' }));
                  }
                }}
              >
                Copy link / Share
              </button>
            </div>

            <div className="invite-friends-list">
              {friends.length === 0 ? (
                <p className="empty-sub">No friends found.</p>
              ) : (
                friends.map((f) => {
                  const isInvited = invitedIds.includes(f.id);
                  const name = f.displayName ?? f.username ?? 'Friend';
                  return (
                    <div key={f.id} className="invite-friend-row">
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
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        disabled={isInvited}
                        onClick={() => handleInviteFriend(f.id)}
                      >
                        {isInvited ? 'Invited' : 'Invite'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
