/* eslint-disable */
// @ts-nocheck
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
