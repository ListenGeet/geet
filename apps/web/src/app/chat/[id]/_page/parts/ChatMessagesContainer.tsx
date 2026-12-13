/* eslint-disable */
// @ts-nocheck
      <div className="chat-messages-container">
        {loading ? (
          <p className="hint-text">Loading conversation…</p>
        ) : (
          messages.map((m, index) => {
            const isMine = m.senderId === me?.id;
            const prev = messages[index - 1];
            const isGrouped =
              prev &&
              prev.senderId === m.senderId &&
              Math.abs(new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime()) <
                120000;

            const isLastMessage = index === messages.length - 1;
            const isSeen =
              isMine &&
              otherReadAt &&
              new Date(m.createdAt).getTime() <= new Date(otherReadAt).getTime();

            return (
              <div
                key={m.id}
                className={`message-wrapper ${isMine ? 'message-mine' : 'message-theirs'} ${isGrouped ? 'message-grouped' : ''}`}
              >
                {m.kind === 'track' && m.track ? (
                  <div className="track-card-message">
                    <img
                      src={m.track.coverUrl}
                      alt=""
                      width={64}
                      height={64}
                      className="cover-64"
                    />
                    <div className="track-card-meta">
                      <strong>{m.track.title}</strong>
                      <p>{m.track.artist}</p>
                    </div>
                    {m.track.status === 'ready' && (
                      <button
                        type="button"
                        className="btn-play-white"
                        aria-label={`Play ${m.track.title}`}
                        onClick={() => void player.playTrack(m.track!)}
                      >
                        <Icon icon={Play} size={18} />
                      </button>
                    )}
                  </div>
                ) : m.kind === 'jam' && m.jam ? (
                  <div className="jam-card-message">
                    <div className="five-bar-mark" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <div>
                      <strong>Jam with {friendName}</strong>
                      <p>{m.jam.memberCount} listening</p>
                    </div>
                    {!m.jam.isEnded ? (
                      <Link href={`/j/${m.jam.code}`} className="btn btn-primary btn-xs">
                        Join
                      </Link>
                    ) : (
                      <span className="jam-ended-text">Jam ended</span>
                    )}
                  </div>
                ) : (
                  <div
                    className={`message-bubble ${isMine ? 'bubble-accent' : 'bubble-raised'}`}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (isMine && !m.deletedAt) void handleDeleteMessage(m.id);
                    }}
                  >
                    <p className={m.deletedAt ? 'italic text-3' : ''}>{m.body}</p>
                  </div>
                )}

                {isLastMessage && isSeen && <span className="seen-indicator">Seen</span>}
              </div>
            );
          })
        )}

        {isTypingRemote && (
          <div className="typing-bubble">
            <Equalizer />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
