/* eslint-disable */
// @ts-nocheck
            <div className="listening-now-section">
              <div className="friends-section-title">
                <div>
                  <span className="friends-eyebrow">RIGHT NOW</span>
                  <h2>On repeat</h2>
                </div>
                <span className="friends-live-count">{listeningFriends.length} listening</span>
              </div>
              <div className="listening-now-scroll">
                {listeningFriends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="listening-avatar-card"
                    onClick={() => void openChatWithFriend(f.id)}
                  >
                    <div className="avatar-ring-yellow">
                      {f.avatarUrl ? (
                        <img
                          src={f.avatarUrl}
                          alt=""
                          width={56}
                          height={56}
                          className="avatar-56"
                        />
                      ) : (
                        <div className="avatar-fallback-56">
                          {(f.displayName ?? f.username ?? 'F')[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="listening-name">
                      {f.displayName?.split(' ')[0] ?? f.username}
                    </span>
                    <span className="listening-song-title truncate">
                      {f.listening?.trackTitle} · {f.listening?.artist}
                    </span>
                  </button>
                ))}
              </div>
            </div>
