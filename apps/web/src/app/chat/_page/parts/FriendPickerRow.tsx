/* eslint-disable */
// @ts-nocheck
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
