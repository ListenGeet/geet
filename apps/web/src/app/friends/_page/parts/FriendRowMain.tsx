/* eslint-disable */
// @ts-nocheck
                        <button
                          type="button"
                          className="friend-row-main"
                          onClick={() => void openChatWithFriend(f.id)}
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
                          <div className="friend-row-info">
                            <strong>{name}</strong>
                            {f.listening ? (
                              <span className="friend-status active">
                                <Equalizer />
                                Listening to {f.listening.trackTitle}
                              </span>
                            ) : f.username ? (
                              <span className="friend-username">@{f.username}</span>
                            ) : null}
                          </div>
                        </button>
