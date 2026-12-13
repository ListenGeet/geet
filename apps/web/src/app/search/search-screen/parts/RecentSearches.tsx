/* eslint-disable */
// @ts-nocheck
              <div className="recent-searches">
                {recent.map((item) => (
                  <div key={item}>
                    <button
                      className="recent-query"
                      onClick={() => {
                        setQuery(item);
                        window.dispatchEvent(
                          new CustomEvent('geet:search-value', { detail: item }),
                        );
                      }}
                    >
                      <Icon icon={ClockCounterClockwise} size={20} />
                      {item}
                    </button>
                    <button
                      className="btn-icon"
                      aria-label={`Remove ${item}`}
                      onClick={() => {
                        const next = recent.filter((value) => value !== item);
                        setRecent(next);
                        if (status === 'guest') {
                          try {
                            localStorage.setItem('geet-searches', JSON.stringify(next));
                          } catch {
                            /* storage can be unavailable */
                          }
                        } else {
                          void api(`/api/search/history?q=${encodeURIComponent(item)}`, {
                            method: 'DELETE',
                          }).catch(() => undefined);
                        }
                      }}
                    >
                      <Icon icon={X} size={18} />
                    </button>
                  </div>
                ))}
                {status === 'ready' ? (
                  <button
                    className="btn btn-text"
                    onClick={() => {
                      setRecent([]);
                      void api('/api/search/history', { method: 'DELETE' }).catch(() => undefined);
                    }}
                  >
                    Clear all
                  </button>
                ) : null}
              </div>
