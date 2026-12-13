/* eslint-disable */
// @ts-nocheck
                  <div className="notification-actions">
                    {item.kind === 'friend_request' && item.referenceId && (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-xs"
                          onClick={() => handleAcceptRequest(item.referenceId!)}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn-text btn-xs"
                          onClick={() => handleDeclineRequest(item.referenceId!)}
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {item.kind === 'suggestion' && item.track && (
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        onClick={() => {
                          void player.playTrack({
                            id: item.track!.id,
                            title: item.track!.title,
                            artist: item.track!.artist,
                            coverUrl: item.track!.coverUrl,
                          });
                          onClose();
                        }}
                      >
                        Play
                      </button>
                    )}
                    {item.kind === 'jam_invite' && item.referenceId && (
                      <Link
                        href={`/j/${item.referenceId}`}
                        className="btn btn-primary btn-xs"
                        onClick={onClose}
                      >
                        Join
                      </Link>
                    )}
                  </div>
