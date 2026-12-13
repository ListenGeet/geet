/* eslint-disable */
// @ts-nocheck
    <main className="page chat-thread-page">
      {/* Header (56px) */}
      <header className="chat-header">
        <button
          type="button"
          className="btn-icon"
          aria-label="Back to messages"
          onClick={() => router.push('/chat')}
        >
          <Icon icon={ArrowLeft} size={20} />
        </button>

        {conversation?.participant.avatarUrl ? (
          <img
            src={conversation.participant.avatarUrl}
            alt=""
            className="avatar-32"
            width={32}
            height={32}
          />
        ) : (
          <div className="avatar-fallback-32">{friendName[0]?.toUpperCase()}</div>
        )}

        <div className="chat-header-info">
          <strong>{friendName}</strong>
          <span className="chat-status-line">{isTypingRemote ? 'Typing…' : 'Active'}</span>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="btn-icon"
            aria-label="Start a jam"
            onClick={handleStartJam}
          >
            <Icon icon={UsersThree} size={20} />
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Options"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon icon={DotsThreeVertical} size={20} />
          </button>
        </div>

        {menuOpen && (
          <div className="menu-popover" onClick={() => setMenuOpen(false)}>
            <button type="button" className="menu-item" onClick={handleRemoveFriend}>
              Remove friend
            </button>
            <button type="button" className="menu-item danger" onClick={handleBlockFriend}>
              Block
            </button>
          </div>
        )}
      </header>

      {/* Messages list */}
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

      {/* Composer */}
      <footer className="chat-composer">
        <button
          type="button"
          className="btn-icon"
          aria-label="Share a song"
          onClick={() => setTrackPickerOpen(true)}
        >
          <Icon icon={MusicNote} size={22} />
        </button>

        <textarea
          className="composer-textarea"
          placeholder="Message"
          rows={1}
          maxLength={1000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleBroadcastTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSendText();
            }
          }}
        />

        {text.length >= 900 && <span className="composer-counter">{1000 - text.length}</span>}

        <button
          type="button"
          className="btn-send-round"
          disabled={!text.trim() || sending}
          aria-label="Send message"
          onClick={handleSendText}
        >
          {sending ? <Equalizer /> : <Icon icon={ArrowUp} size={20} />}
        </button>
      </footer>

      {/* Track Picker Sheet */}
      {trackPickerOpen && (
        <div className="dialog-backdrop" onClick={() => setTrackPickerOpen(false)}>
          <aside
            className="suggest-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Share a song"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <h2>Share a song</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Close"
                onClick={() => setTrackPickerOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="tab-strip">
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'now' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('now')}
              >
                Now playing
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'favorites' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('favorites')}
              >
                Favourites
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'search' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('search')}
              >
                Search
              </button>
            </div>

            <div className="track-picker-content">
              {pickerTab === 'now' &&
                (player.track ? (
                  <div
                    className="picker-track-row"
                    onClick={() => void handleSendTrack(player.track!)}
                  >
                    <img
                      src={player.track.coverUrl ?? `/api/cover/${player.track.id}`}
                      alt=""
                      width={44}
                      height={44}
                    />
                    <div>
                      <strong>{player.track.title}</strong>
                      <p>{player.track.artist}</p>
                    </div>
                  </div>
                ) : (
                  <p className="empty-sub">Nothing is playing right now.</p>
                ))}

              {pickerTab === 'favorites' &&
                (favorites.length === 0 ? (
                  <p className="empty-sub">No favourite songs yet.</p>
                ) : (
                  favorites.map((t) => (
                    <div
                      key={t.id}
                      className="picker-track-row"
                      onClick={() => void handleSendTrack(t)}
                    >
                      <img src={t.coverUrl ?? `/api/cover/${t.id}`} alt="" width={44} height={44} />
                      <div>
                        <strong>{t.title}</strong>
                        <p>{t.artist}</p>
                      </div>
                    </div>
                  ))
                ))}

              {pickerTab === 'search' && (
                <>
                  <input
                    type="text"
                    className="field-input"
                    placeholder="Search songs"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchResults.map((t) => (
                    <div
                      key={t.id}
                      className="picker-track-row"
                      onClick={() => void handleSendTrack(t)}
                    >
                      <img src={t.coverUrl ?? `/api/cover/${t.id}`} alt="" width={44} height={44} />
                      <div>
                        <strong>{t.title}</strong>
                        <p>{t.artist}</p>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
