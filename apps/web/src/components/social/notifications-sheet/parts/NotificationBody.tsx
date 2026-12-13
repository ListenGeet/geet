/* eslint-disable */
// @ts-nocheck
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
