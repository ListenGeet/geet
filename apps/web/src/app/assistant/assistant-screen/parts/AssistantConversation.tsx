/* eslint-disable */
// @ts-nocheck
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
