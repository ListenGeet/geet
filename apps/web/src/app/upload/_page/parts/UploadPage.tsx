/* eslint-disable */
// @ts-nocheck
    <main className="upload-page">
      <h1>Upload a song</h1>
      <p>
        Audio files up to 50 MB. Select one or more songs. Your uploads will be checked before they
        become playable.
      </p>
      <p>
        Only upload music you made or have permission to use. Songs reported for copyright may be
        removed, and repeat violations can lose upload access.{' '}
        <Link href="/copyright">Learn about copyright reports</Link>.
      </p>
      <form className="upload-form" onSubmit={submit}>
        <label className="field">
          <span className="field-label">Audio file</span>
          <input
            required
            type="file"
            multiple
            accept="audio/*,.mp3,.m4a,.wav,.flac,.ogg"
            disabled={busy || readingTags}
            onChange={(event) => {
              const selected = Array.from(event.currentTarget.files ?? []);
              void selectFile(selected[0] ?? null);
              setFiles(selected);
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">Song title</span>
          <input
            required
            maxLength={120}
            disabled={busy || readingTags}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Artist</span>
          <input
            required
            maxLength={120}
            disabled={busy || readingTags}
            value={artist}
            onChange={(event) => setArtist(event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Album (optional)</span>
          <input
            maxLength={120}
            disabled={busy || readingTags}
            value={album}
            onChange={(event) => setAlbum(event.target.value)}
          />
        </label>
        <label className="field">
          <input
            required
            type="checkbox"
            checked={rightsConfirmed}
            disabled={busy || readingTags}
            onChange={(event) => setRightsConfirmed(event.target.checked)}
          />{' '}
          I own this music or have permission to upload it.
        </label>
        <Button type="submit" loading={busy} disabled={readingTags || !rightsConfirmed}>
          Upload song
        </Button>
      </form>
      <p role="status" aria-live="polite">
        {message}
      </p>
      {uploadedTrack && (
        <section className="upload-confirmation" aria-labelledby="upload-confirmation-title">
          <Image
            className="upload-confirmation-artwork"
            src={
              coverUnavailable
                ? cdnAsset('/illustrations/cover-fallback.svg')
                : `/api/cover/${uploadedTrack.trackId}`
            }
            alt={`Cover art for ${uploadedTrack.title}`}
            width={112}
            height={112}
            unoptimized
            onError={() => setCoverUnavailable(true)}
          />
          <div className="upload-confirmation-copy">
            <p className="upload-confirmation-label">Upload complete</p>
            <h2 id="upload-confirmation-title">{uploadedTrack.title}</h2>
            <p>{uploadedTrack.artist}</p>
          </div>
        </section>
      )}
      <section className="upload-list">
        <h2>Your uploads</h2>
        {uploads.length ? (
          <div className="track-list">
            {uploads.map((item) => (
              <div className="track-row" key={item.id}>
                <span className="track-row-main">
                  <strong>{item.title}</strong>
                  <small>{item.artist}</small>
                </span>
                <span>
                  {item.status === 'failed'
                    ? `Failed · ${item.error ?? 'Try again.'}`
                    : item.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p>No uploads yet.</p>
        )}
      </section>
    </main>
