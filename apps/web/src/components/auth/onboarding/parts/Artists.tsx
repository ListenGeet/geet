/* eslint-disable */
// @ts-nocheck
            <div className="artists" role="group" aria-label="Artists">
              {artists.map((a) => {
                const on = picked.includes(a.artist);
                return (
                  <button
                    key={a.artistKey}
                    type="button"
                    className={`artist ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(picked, setPicked, a.artist)}
                  >
                    <span className="artist-disc">
                      {on ? (
                        <Icon icon={Check} on size={28} />
                      ) : (
                        a.artist.trim().charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="artist-name">{a.artist}</span>
                  </button>
                );
              })}
            </div>
