/* eslint-disable */
// @ts-nocheck
    <main className="admin-page">
      <nav className="admin-tabs" aria-label="Admin sections">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'admin-tab is-active' : 'admin-tab'}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => {
              setTab(item.id);
              setData(null);
              setError('');
              setPromoDraft(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {error ? (
        <div className="admin-alert" role="alert">
          {error}
          <button className="btn btn-secondary btn-sm" type="button" onClick={reload}>
            Try again
          </button>
        </div>
      ) : null}
      {busy && !data ? <p className="text-2">Loadingâ€¦</p> : null}

      {tab === 'overview' && overview ? (
        <section aria-labelledby="admin-title">
          <h1 id="admin-title">Overview</h1>
          <div className="admin-stats">
            <div>
              <strong>{fmt(overview.songsReady)}</strong>
              <span>Songs ready</span>
            </div>
            <div>
              <strong>
                {fmt(overview.processing)} / {fmt(overview.failed)}
              </strong>
              <span>Processing / failed</span>
            </div>
            <div>
              <strong>{fmt(overview.openReports)}</strong>
              <span>Open reports</span>
            </div>
            <div>
              <strong>{fmt(overview.activeUsers7d)}</strong>
              <span>Active users Â· 7 days</span>
            </div>
          </div>
          <div className="admin-meters">
            <Meter label="Storage" used={overview.storage.used} cap={overview.storage.cap} />
            <Meter
              label="Download egress this month"
              used={overview.egress.used}
              cap={overview.egress.cap}
              suffix="estimated, from file sizes"
            />
            <div>
              <strong>Ask Geet today</strong>
              <span>
                {fmt(overview.assistant.today)} messages Â· {overview.assistant.limitPerUser} per
                person
              </span>
            </div>
            <div>
              <strong>Storage provider</strong>
              <span>
                {overview.provider} Â· {overview.bucket}
              </span>
            </div>
          </div>
          <h2>Needs attention</h2>
          {overview.needsAttention.length ? (
            <ul className="admin-attention">
              {overview.needsAttention.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => setTab('reports')}>
                    {item.reason} Â· {new Date(item.created_at).toLocaleDateString()}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-2">Nothing needs attention.</p>
          )}
          <h2>Recent admin actions</h2>
          <ul className="admin-log">
            {overview.audit.map((item) => (
              <li key={item.id}>
                <span>{item.action.replaceAll('_', ' ')}</span>
                <time>{new Date(item.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === 'reports' && data ? (
        <section className="admin-workspace">
          <div>
            <h1>Reports</h1>
            <div className="admin-filters">
              <select
                aria-label="Filter reports by status"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?status=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="open">Open</option>
                <option value="dismissed">Dismissed</option>
                <option value="removed">Removed</option>
              </select>
              <select
                aria-label="Filter reports by kind"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?kind=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="">All kinds</option>
                <option value="song">Song report</option>
                <option value="copyright">Copyright</option>
              </select>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Song</th>
                    <th>Reason</th>
                    <th>Kind</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <button
                          type="button"
                          className="admin-row-button"
                          onClick={() => setSelectedReport(report)}
                        >
                          {report.tracks?.title ?? 'Song unavailable'}
                          <small>{report.tracks?.artist ?? ''}</small>
                        </button>
                      </td>
                      <td>{report.reason}</td>
                      <td>{report.kind === 'copyright' ? 'Copyright' : 'Song'}</td>
                      <td>{new Date(report.created_at).toLocaleDateString()}</td>
                      <td>{report.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {selectedReport ? (
            <aside className="admin-review" aria-label="Report review">
              <button className="admin-close" type="button" onClick={() => setSelectedReport(null)}>
                Close
              </button>
              <h2>{selectedReport.tracks?.title ?? 'Song unavailable'}</h2>
              <p>{selectedReport.tracks?.artist}</p>
              <dl>
                <dt>Reason</dt>
                <dd>{selectedReport.reason}</dd>
                <dt>Details</dt>
                <dd>{selectedReport.note || 'No additional note.'}</dd>
                <dt>Reported</dt>
                <dd>{new Date(selectedReport.created_at).toLocaleString()}</dd>
                {selectedReport.kind === 'copyright' ? (
                  <>
                    <dt>Claimant</dt>
                    <dd>{String(selectedReport.claimant?.name ?? 'Copyright claimant')}</dd>
                    <dt>Contact</dt>
                    <dd>{String(selectedReport.claimant?.email ?? '')}</dd>
                    <dt>Work</dt>
                    <dd>{String(selectedReport.claimant?.work ?? '')}</dd>
                    <dt>Location</dt>
                    <dd>{String(selectedReport.claimant?.location ?? '')}</dd>
                  </>
                ) : null}
              </dl>
              {selectedReport.track_id ? (
                <Link href={`/t/${selectedReport.track_id}`} target="_blank">
                  Open song page
                </Link>
              ) : null}
              <div className="admin-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => void actOnReport('dismiss')}
                >
                  Dismiss report
                </button>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => void actOnReport('hide')}
                >
                  Hide track
                </button>
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void actOnReport('remove')}
                >
                  Remove track
                </button>
              </div>
            </aside>
          ) : null}
        </section>
      ) : null}

      {tab === 'tracks' && data ? (
        <section className="admin-workspace">
          <div>
            <h1>Tracks</h1>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Song</th>
                    <th>Language</th>
                    <th>Status</th>
                    <th>Plays</th>
                    <th>File size</th>
                  </tr>
                </thead>
                <tbody>
                  {tracks.map((track) => (
                    <tr key={track.id}>
                      <td>
                        <button
                          type="button"
                          className="admin-row-button"
                          onClick={() => setSelectedTrack(track)}
                        >
                          {track.title}
                          <small>{track.artist}</small>
                        </button>
                      </td>
                      <td>{track.language ?? 'â€”'}</td>
                      <td>{track.status}</td>
                      <td>{fmt(track.plays)}</td>
                      <td>
                        {track.track_files?.reduce((n, item) => n + Number(item.size_bytes ?? 0), 0)
                          ? size(
                              track.track_files.reduce(
                                (n, item) => n + Number(item.size_bytes ?? 0),
                                0,
                              ),
                            )
                          : 'â€”'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {selectedTrack ? (
            <aside className="admin-review" aria-label="Track details">
              <button className="admin-close" type="button" onClick={() => setSelectedTrack(null)}>
                Close
              </button>
              <h2>{selectedTrack.title}</h2>
              <p>
                {selectedTrack.artist} Â· {selectedTrack.status} Â· {fmt(selectedTrack.plays)} plays
              </p>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() =>
                  void player.playTrack(
                    {
                      id: selectedTrack.id,
                      title: selectedTrack.title,
                      artist: selectedTrack.artist,
                      durationMs: selectedTrack.duration_ms,
                    },
                    [],
                    'Admin',
                  )
                }
              >
                Play full song
              </button>
              <div className="admin-edit-fields">
                <label>
                  Title
                  <input id="edit-title" defaultValue={selectedTrack.title} />
                </label>
                <label>
                  Artist
                  <input id="edit-artist" defaultValue={selectedTrack.artist} />
                </label>
                <label>
                  Album
                  <input id="edit-album" defaultValue={selectedTrack.album ?? ''} />
                </label>
                <label>
                  Language
                  <input id="edit-language" defaultValue={selectedTrack.language ?? ''} />
                </label>
                <label>
                  Genre
                  <input id="edit-genre" defaultValue={selectedTrack.genre ?? ''} />
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const value = (id: string) =>
                      (document.getElementById(id) as HTMLInputElement).value;
                    void post('/api/admin/tracks', 'PATCH', {
                      trackId: selectedTrack.id,
                      title: value('edit-title'),
                      artist: value('edit-artist'),
                      album: value('edit-album') || null,
                      language: value('edit-language') || null,
                      genre: value('edit-genre') || null,
                    });
                  }}
                >
                  Save changes
                </button>
              </div>
              <div className="admin-actions">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() =>
                    void actOnTrack(selectedTrack.status === 'hidden' ? 'unhide' : 'hide')
                  }
                >
                  {selectedTrack.status === 'hidden' ? 'Unhide' : 'Hide'}
                </button>
                {selectedTrack.status === 'failed' ? (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => void actOnTrack('retry')}
                  >
                    Retry processing
                  </button>
                ) : null}
                <button
                  className="btn btn-danger"
                  type="button"
                  onClick={() => void actOnTrack('remove')}
                >
                  Remove
                </button>
              </div>
              {selectedTrack.error ? <p className="admin-alert">{selectedTrack.error}</p> : null}
            </aside>
          ) : null}
        </section>
      ) : null}

      {tab === 'promos' && data ? (
        <section>
          <div className="admin-section-heading">
            <h1>Promos</h1>
            <button type="button" className="btn btn-primary" onClick={newPromo}>
              New promo
            </button>
          </div>
          {promoDraft ? (
            <div className="admin-promo-editor">
              <form onSubmit={(event) => void savePromo(event)}>
                <h2>
                  {promos.some((promo) => promo.id === promoDraft.id) ? 'Edit promo' : 'New promo'}
                </h2>
                <label>
                  Image Â· JPG, PNG or WebP, up to 2 MB
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setPromoFile(file);
                      if (file)
                        setPromoDraft((current) =>
                          current ? { ...current, imageUrl: URL.createObjectURL(file) } : current,
                        );
                    }}
                  />
                </label>
                <label>
                  Kicker
                  <input
                    maxLength={24}
                    value={promoDraft.kicker}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, kicker: event.target.value })
                    }
                  />
                </label>
                <label>
                  Title
                  <input
                    required
                    maxLength={60}
                    value={promoDraft.title}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, title: event.target.value })
                    }
                  />
                </label>
                <label>
                  Button label
                  <input
                    maxLength={16}
                    value={promoDraft.buttonLabel}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, buttonLabel: event.target.value })
                    }
                  />
                </label>
                <label>
                  Link
                  <input
                    required
                    value={promoDraft.link}
                    onChange={(event) => setPromoDraft({ ...promoDraft, link: event.target.value })}
                    placeholder="/artist/name or https://â€¦"
                  />
                </label>
                <div className="admin-date-fields">
                  <label>
                    Starts
                    <input
                      type="datetime-local"
                      value={promoDraft.startsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, startsAt: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Ends
                    <input
                      type="datetime-local"
                      value={promoDraft.endsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, endsAt: event.target.value })
                      }
                    />
                  </label>
                </div>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={promoDraft.active}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, active: event.target.checked })
                    }
                  />
                  Active
                </label>
                <div className="admin-actions">
                  <button className="btn btn-primary" type="submit" disabled={promoSaving}>
                    {promoSaving ? 'Savingâ€¦' : 'Save'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => setPromoDraft(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
              <div>
                <h2>Live preview</h2>
                {promoDraft.imageUrl ? (
                  <PromoBanner
                    promos={[
                      {
                        id: promoDraft.id,
                        kicker: promoDraft.kicker || 'FEATURED',
                        title: promoDraft.title || 'Promo title',
                        buttonLabel: promoDraft.buttonLabel,
                        imageUrl: promoDraft.imageUrl,
                        link: promoDraft.link || '/',
                      },
                    ]}
                  />
                ) : (
                  <div className="admin-promo-empty">Choose an image to preview the banner.</div>
                )}
              </div>
            </div>
          ) : null}
          <div className="admin-promo-list">
            {promos.map((promo) => (
              <article key={promo.id}>
                <Image
                  src={cdnAsset(promo.imageUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={120}
                  height={50}
                  unoptimized
                />
                <div>
                  <strong>{promo.title}</strong>
                  <small>
                    {promo.active ? 'Active' : 'Off'} Â·{' '}
                    {promo.starts_at
                      ? new Date(promo.starts_at).toLocaleDateString()
                      : 'No start date'}
                  </small>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={() => editPromo(promo)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  type="button"
                  onClick={() => void deletePromo(promo)}
                >
                  Delete
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'artists' && data ? (
        <section>
          <h1>Artist images</h1>
          <p>
            Upload a JPG, PNG or WebP image, up to 2 MB. Credits are matched without regard to
            letter case.
          </p>
          <form className="admin-promo-editor" onSubmit={(event) => void saveArtistImage(event)}>
            <label>
              Artist name
              <input
                required
                maxLength={120}
                value={artistName}
                onChange={(event) => setArtistName(event.target.value)}
              />
            </label>
            <label>
              Image · JPG, PNG or WebP, up to 2 MB
              <input
                required
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setArtistFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <button className="btn btn-primary" disabled={artistSaving || !artistFile}>
              {artistSaving ? 'Uploading…' : 'Upload image'}
            </button>
          </form>
          <div className="admin-promo-list">
            {(
              (data.items ?? []) as { artist_key: string; version: number; updated_at: string }[]
            ).map((item) => (
              <article key={item.artist_key}>
                <div>
                  <strong>{item.artist_key}</strong>
                  <small>
                    Updated {new Date(item.updated_at).toLocaleDateString()} · version{' '}
                    {item.version}
                  </small>
                </div>
                <Link href={`/artist/${encodeURIComponent(item.artist_key)}`}>View artist</Link>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'emails' && data ? <EmailAdmin data={data} api={api} reload={reload} /> : null}
      {tab === 'usage' && data ? <UsageAdmin data={data} /> : null}
    </main>
