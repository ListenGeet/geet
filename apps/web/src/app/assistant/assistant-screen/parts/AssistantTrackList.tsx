/* eslint-disable */
// @ts-nocheck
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
