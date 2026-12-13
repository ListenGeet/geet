/* eslint-disable */
// @ts-nocheck
                <section className="search-top">
                  <Image
                    src={cdnAsset(data.top.coverUrl ?? '/illustrations/cover-fallback.svg')}
                    alt={`${data.top.album || data.top.title} cover`}
                    width={96}
                    height={96}
                    unoptimized
                  />
                  <div>
                    <small>Top result</small>
                    <h2>{data.top.title}</h2>
                    <p>{data.top.artist}</p>
                  </div>
                  <button
                    className="play-control"
                    aria-label={`Play ${data.top.title}`}
                    onClick={() => playResults(data.top!)}
                  >
                    <Icon icon={Play} />
                  </button>
                </section>
