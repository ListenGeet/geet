/* eslint-disable */
// @ts-nocheck
              <div className={`track-list ${view === 'grid' ? 'library-grid' : ''}`}>
                {downloads.map((item) => {
                  const track = offlineTrack(item);
                  return (
                    <div className="track-row" key={item.id}>
                      <button
                        className="track-row-main"
                        onClick={() =>
                          void player.playTrack(track, downloads.map(offlineTrack), 'Downloads')
                        }
                      >
                        <Image
                          src={cdnAsset(item.coverUrl ?? '/illustrations/cover-fallback.svg')}
                          alt=""
                          width={48}
                          height={48}
                          unoptimized
                        />
                        <span>
                          <strong>{item.title}</strong>
                          <small>{item.artist}</small>
                        </span>
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => void deleteDownload(item.id)}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
