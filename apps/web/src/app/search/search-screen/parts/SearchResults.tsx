/* eslint-disable */
// @ts-nocheck
            <div className="search-results">
              {type === 'all' && data.top ? (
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
              ) : null}
              {data.songs.length ? (
                <Section
                  title="Songs"
                  more={
                    type === 'all' ? `/search?q=${encodeURIComponent(query)}&type=songs` : undefined
                  }
                >
                  <TrackRows
                    tracks={type === 'all' ? data.songs.slice(0, 4) : data.songs}
                    source="Search"
                    onSelect={() => remember(query)}
                  />
                </Section>
              ) : null}
              {data.artists.length && type !== 'songs' ? (
                <Section
                  title="Artists"
                  more={
                    type === 'all'
                      ? `/search?q=${encodeURIComponent(query)}&type=artists`
                      : undefined
                  }
                >
                  <ArtistCards
                    artists={data.artists.map((artist) => ({
                      key: artist.key,
                      artist: artist.name,
                      coverUrl: artist.coverUrl,
                    }))}
                  />
                </Section>
              ) : null}
            </div>
