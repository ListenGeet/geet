/* eslint-disable */
// @ts-nocheck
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
