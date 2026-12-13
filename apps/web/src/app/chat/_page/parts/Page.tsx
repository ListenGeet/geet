/* eslint-disable */
// @ts-nocheck
    <main className="page chat-list-page">
      <header className="page-header flex-between social-page-heading">
        <div>
          <span className="social-page-eyebrow">YOUR CONVERSATIONS</span>
          <h1>Messages</h1>
          <p>Good songs are better when they’re shared.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary chat-new-message"
          onClick={() => setFriendPickerOpen(true)}
        >
          <Icon icon={NotePencil} size={22} />
          <span>New message</span>
        </button>
      </header>

      <div className="search-wrap">
        <label className="shell-search">
          <Icon icon={MagnifyingGlass} size={18} />
          <input
            type="text"
            placeholder="Search messages"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>

      {loading ? (
        <p className="hint-text">Loading messages…</p>
      ) : filteredConversations.length === 0 ? (
        <div className="friends-empty">
          <h2>No messages yet</h2>
          <p>Start a conversation with a friend.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setFriendPickerOpen(true)}
          >
            Find a friend
          </button>
        </div>
      ) : (
        <div className="conversation-list">
          {filteredConversations.map((c) => {
            const name = c.participant.displayName ?? c.participant.username ?? 'Friend';
            let preview = '';
            if (c.lastMessage) {
              if (c.lastMessage.kind === 'track') {
                preview = `♪ ${c.lastMessage.trackTitle ?? 'Song'}`;
              } else if (c.lastMessage.kind === 'jam') {
                preview = 'Jam invite';
              } else {
                preview = c.lastMessage.body ?? '';
              }
            }

            return (
              <Link
                key={c.id}
                href={`/chat/${c.id}`}
                className={`conversation-row ${c.unreadCount > 0 ? 'conversation-unread' : ''}`}
              >
                {c.participant.avatarUrl ? (
                  <img
                    src={c.participant.avatarUrl}
                    alt=""
                    className="avatar-48"
                    width={48}
                    height={48}
                  />
                ) : (
                  <div className="avatar-fallback-48">{name[0]?.toUpperCase()}</div>
                )}

                <div className="conv-info">
                  <div className="conv-top">
                    <strong className={c.unreadCount > 0 ? 'font-bold' : ''}>{name}</strong>
                    <span className="conv-time">{formatTime(c.lastMessage?.createdAt)}</span>
                  </div>
                  <div className="conv-bottom">
                    <span className="conv-preview truncate">{preview || 'Say hello'}</span>
                    {c.unreadCount > 0 && <span className="badge-count">{c.unreadCount}</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* New message friend picker modal */}
      {friendPickerOpen && (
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
      )}
    </main>
