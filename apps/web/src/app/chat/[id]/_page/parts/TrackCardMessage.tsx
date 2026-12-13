/* eslint-disable */
// @ts-nocheck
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
