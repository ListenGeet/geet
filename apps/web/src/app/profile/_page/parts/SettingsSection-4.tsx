/* eslint-disable */
// @ts-nocheck
      <section className="settings-section">
        <h2>Blocked people</h2>
        {blockedUsers.length === 0 ? (
          <p className="hint-text">You haven&apos;t blocked anyone.</p>
        ) : (
          <div className="blocked-list">
            {blockedUsers.map((u) => {
              const name = u.displayName ?? u.username ?? 'User';
              return (
                <div key={u.id} className="blocked-row flex-between">
                  <div>
                    <strong>{name}</strong>
                    {u.username && <span> (@{u.username})</span>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-xs"
                    onClick={() => handleUnblock(u.id)}
                  >
                    Unblock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
