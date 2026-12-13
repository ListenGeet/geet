/* eslint-disable */
// @ts-nocheck
        <div className="notifications-list">
          {status === 'loading' ||
          (status === 'ready' && notificationsLoading && notifications.length === 0) ? (
            <div className="notifications-empty" role="status" aria-busy="true">
              <LoadingSpinner />
              <p>Loading notifications…</p>
            </div>
          ) : notificationsError ? (
            <div className="notifications-empty" role="alert">
              <p>Couldn’t load notifications.</p>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={() => void fetchNotifications()}
              >
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="notifications-empty">
              <Equalizer paused />
              <p>You&apos;re all caught up.</p>
            </div>
          ) : (
            notifications.map((item) => {
              const isUnread = !item.readAt;
              const actorName = item.actor.displayName || item.actor.username || 'Someone';

              return (
                <div
                  key={item.id}
                  className={`notification-row ${isUnread ? 'notification-unread' : ''}`}
                >
                  {isUnread && <span className="notification-dot" aria-hidden="true" />}
                  {item.track ? (
                    <img
                      src={item.track.coverUrl}
                      alt=""
                      className="notification-cover"
                      width={44}
                      height={44}
                    />
                  ) : item.actor.avatarUrl ? (
                    <img
                      src={item.actor.avatarUrl}
                      alt=""
                      className="notification-avatar"
                      width={44}
                      height={44}
                    />
                  ) : (
                    <div className="notification-avatar-fallback">
                      {actorName[0]?.toUpperCase()}
                    </div>
                  )}

                  <div className="notification-body">
                    {item.kind === 'friend_request' && (
                      <p>
                        <strong>{actorName}</strong> sent you a friend request.
                      </p>
                    )}
                    {item.kind === 'request_accepted' && (
                      <p>
                        <strong>{actorName}</strong> accepted your request.
                      </p>
                    )}
                    {item.kind === 'suggestion' && (
                      <p>
                        <strong>{actorName}</strong> suggested{' '}
                        <strong>{item.track?.title ?? 'a song'}</strong>.
                      </p>
                    )}
                    {item.kind === 'jam_invite' && (
                      <p>
                        <strong>{actorName}</strong> invited you to a jam.
                      </p>
                    )}
                    <span className="notification-time">
                      {new Date(item.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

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
                </div>
              );
            })
          )}
        </div>
