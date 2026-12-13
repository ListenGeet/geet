/* eslint-disable */
// @ts-nocheck
    <main className="assistant-page">
      <header className="assistant-heading">
        <div>
          <h1>Ask Geet</h1>
          <p>Only knows songs on Geet.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={newChat}>
          New chat
        </button>
      </header>
      <section
        className="assistant-conversation"
        aria-label="Conversation with Ask Geet"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="assistant-starters">
            {starters.map((starter) => (
              <button
                type="button"
                className="assistant-starter"
                key={starter}
                onClick={() => void send(starter)}
              >
                {starter}
              </button>
            ))}
          </div>
        ) : (
          messages.map((message, index) => (
            <article
              className={`assistant-message assistant-${message.role}`}
              key={`${index}-${message.role}`}
            >
              {message.role === 'user' ? (
                <p className="assistant-user-text">{message.content}</p>
              ) : (
                <div className="assistant-answer">
                  <AskGlyph />
                  <div>
                    <p>{message.content}</p>
                    {message.cards?.map((card, cardIndex) => (
                      <div className="assistant-result" key={cardIndex}>
                        {card.tracks?.length ? (
                          <>
                            <div className="assistant-track-list">
                              {card.tracks.slice(0, 8).map((track) => (
                                <div className="assistant-track" key={track.id}>
                                  <Image
                                    src={cdnAsset(
                                      track.coverUrl ?? '/illustrations/cover-fallback.svg',
                                    )}
                                    alt=""
                                    width={48}
                                    height={48}
                                    unoptimized
                                  />
                                  <div className="assistant-track-title">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void player.playTrack(
                                          track,
                                          card.tracks ?? [track],
                                          'Ask Geet',
                                        )
                                      }
                                    >
                                      {track.title}
                                    </button>
                                    <Link href={`/artist/${encodeURIComponent(track.artist)}`}>
                                      {track.artist}
                                    </Link>
                                  </div>
                                  <button
                                    type="button"
                                    className="btn-icon"
                                    aria-label={`Add ${track.title} to a playlist`}
                                    onClick={() => void openPicker([track])}
                                  >
                                    <Icon icon={Plus} size={20} />
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="assistant-result-actions">
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() =>
                                  void player.playTrack(card.tracks![0]!, card.tracks!, 'Ask Geet')
                                }
                              >
                                Play all
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => void openPicker(card.tracks!)}
                              >
                                Add all to playlist
                              </button>
                            </div>
                          </>
                        ) : null}
                        {card.play?.length ? (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() =>
                              void player.playTrack(card.play![0]!, card.play!, 'Ask Geet')
                            }
                          >
                            Play songs
                          </button>
                        ) : null}
                        {card.proposal ? (
                          <div className="assistant-proposal">
                            <strong>
                              {card.proposal.action === 'create'
                                ? card.proposal.name
                                : card.proposal.playlistName}
                            </strong>
                            <span>{card.proposal.tracks.length} songs</span>
                            <button
                              type="button"
                              className="btn btn-primary"
                              onClick={() => void confirmProposal(card.proposal!)}
                            >
                              {card.proposal.action === 'create' ? 'Create playlist' : 'Add songs'}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))
        )}
        {busy ? (
          <div className="assistant-thinking" role="status">
            <AskGlyph />
            <span className="assistant-bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>Looking through Geet…</span>
          </div>
        ) : null}
        <div ref={bottom} />
      </section>
      {remaining !== null && remaining <= 5 && remaining > 0 ? (
        <p className="assistant-limit">{remaining} questions left today.</p>
      ) : null}
      {remaining === 0 ? (
        <p className="assistant-limit">You've used today's questions. Back tomorrow.</p>
      ) : null}
      {notice ? (
        <p className="assistant-notice" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <div className="assistant-error" role="alert">
          <span>{error}</span>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => {
              const lastIndex = messages.map((item) => item.role).lastIndexOf('user');
              const last = messages[lastIndex];
              if (last) void send(last.content, messages.slice(0, lastIndex));
            }}
          >
            Retry
          </button>
        </div>
      ) : null}
      {picker ? (
        <div className="assistant-picker">
          <label htmlFor="assistant-playlist">Add to playlist</label>
          <select
            id="assistant-playlist"
            value={picker.selected}
            onChange={(event) => setPicker({ ...picker, selected: event.target.value })}
          >
            <option value="">Choose a playlist</option>
            {playlists.map((playlist) => (
              <option key={playlist.id} value={playlist.id}>
                {playlist.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!picker.selected}
            onClick={() => void confirmAdd()}
          >
            Add
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close playlist picker"
            onClick={() => setPicker(null)}
          >
            <Icon icon={X} />
          </button>
        </div>
      ) : null}
      <form className="assistant-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="assistant-input">
          Ask for a song, mood or playlist
        </label>
        <input
          id="assistant-input"
          value={input}
          maxLength={500}
          placeholder="Ask for a song, mood or playlist"
          onChange={(event) => setInput(event.target.value)}
          disabled={busy || remaining === 0}
        />
        <span className="assistant-char-count">{input.length}/500</span>
        <button
          type="submit"
          className="assistant-send"
          aria-label="Send question"
          disabled={!input.trim() || busy || remaining === 0}
        >
          <Icon icon={ArrowUp} size={21} />
        </button>
      </form>
      <p className="assistant-disclosure">
        Ask Geet can make mistakes. Songs shown are always real Geet tracks.
      </p>
    </main>
