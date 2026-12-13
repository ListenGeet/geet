/* eslint-disable */
// @ts-nocheck
        <div className="dialog-backdrop" onClick={() => setMembersSheetOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Jam members"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>Jam members ({jam.members.length}/8)</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setMembersSheetOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="members-modal-list">
              {jam.members.map((m) => {
                const name = m.user.displayName ?? m.user.username ?? 'Member';
                return (
                  <div key={m.profileId} className="member-modal-row">
                    {m.user.avatarUrl ? (
                      <img
                        src={m.user.avatarUrl}
                        alt=""
                        className="avatar-40"
                        width={40}
                        height={40}
                      />
                    ) : (
                      <div className="avatar-fallback-40">{name[0]?.toUpperCase()}</div>
                    )}
                    <div className="member-modal-info">
                      <strong>{name}</strong>
                      {m.isHost && <span className="host-tag">Host</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
