/* eslint-disable */
// @ts-nocheck
              <div className="cover-cards">
                {data.dailyMixes.map((mix) => (
                  <div className="cover-card daily-mix-card" key={mix.id}>
                    <span className="cover-card-image">
                      <Link
                        href={`/playlist/${mix.id}`}
                        aria-label={`Open ${mix.name}`}
                        tabIndex={-1}
                      >
                        <Image
                          src={cdnAsset(
                            mix.tracks[0]?.coverUrl ?? '/illustrations/cover-fallback.svg',
                          )}
                          alt=""
                          width={180}
                          height={180}
                          unoptimized
                        />
                      </Link>
                      <button
                        type="button"
                        className="cover-card-play"
                        aria-label={`Play ${mix.name}`}
                        disabled={!mix.tracks.length}
                        onClick={() => {
                          const first = mix.tracks[0];
                          if (first) void player.playTrack(first, mix.tracks, mix.name);
                        }}
                      >
                        <Icon icon={Play} size={22} />
                      </button>
                    </span>
                    <Link className="daily-mix-link" href={`/playlist/${mix.id}`}>
                      <strong>{mix.name}</strong>
                      <small>{mix.tracks.length} songs</small>
                    </Link>
                  </div>
                ))}
              </div>
