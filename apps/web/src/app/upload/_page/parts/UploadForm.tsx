/* eslint-disable */
// @ts-nocheck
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
