/* eslint-disable */
// @ts-nocheck
    <main className="search-page">
      <h1>{browsing ? (browseFilter.language ?? browseFilter.genre) : t('search')}</h1>
      {!query.trim() && !browsing ? (
        <>
          {recent.length ? (
            <Section title="Recent searches">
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
            </Section>
          ) : null}
          <Section title="Browse by language">{tiles(languages, 'language')}</Section>
          {genres.length ? (
            <Section title="Browse by genre">{tiles(genres, 'genre')}</Section>
          ) : null}
        </>
      ) : browsing ? (
        loading ? (
          <LoadingRows />
        ) : error ? (
          <EmptyState
            title="Search needs a connection"
            sentence="Check your connection and try again."
            image={cdnAsset('/illustrations/offline.svg')}
          />
        ) : data?.songs.length ? (
          <TrackRows tracks={data.songs} source="Search" />
        ) : (
          <EmptyState title="Nothing here yet" sentence="Songs will appear here soon." />
        )
      ) : (
        <>
          <div className="search-tabs" role="tablist" aria-label="Search result type">
            {(['all', 'songs', 'artists'] as const).map((value) => (
              <button
                key={value}
                role="tab"
                aria-selected={type === value}
                className={type === value ? 'search-tab-active' : ''}
                onClick={() => setType(value)}
              >
                {value === 'all' ? 'All' : value === 'songs' ? 'Songs' : 'Artists'}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="search-results">
              <LoadingRows />
            </div>
          ) : error ? (
            <EmptyState
              title="Couldn't load this"
              sentence="Search needs a connection. Check your connection and try again."
              image={cdnAsset('/illustrations/offline.svg')}
              action={
                <button className="btn btn-secondary" onClick={() => setQuery((value) => value)}>
                  {t('tryAgain')}
                </button>
              }
            />
          ) : !data || (!data.songs.length && !data.artists.length) ? (
            <EmptyState
              title={`No songs for “${query}”`}
              sentence="Check the spelling, or search the artist's name."
              image={cdnAsset('/illustrations/no-results.svg')}
              action={
                <Link
                  className="btn btn-secondary"
                  href={`/assistant?q=${encodeURIComponent(query)}`}
                >
                  Ask Geet to find it
                </Link>
              }
            />
          ) : (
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
          )}
        </>
      )}
      {status === 'guest' && (
        <p className="search-note">You can browse and play previews without an account.</p>
      )}
    </main>
