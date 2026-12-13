/* eslint-disable */
// @ts-nocheck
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
