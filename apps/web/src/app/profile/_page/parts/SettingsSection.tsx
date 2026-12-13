/* eslint-disable */
// @ts-nocheck
      <section className="settings-section">
        <h2>Language</h2>
        <label className="field">
          <span className="field-label">App language</span>
          <select
            value={language}
            disabled={working}
            onChange={(event) => {
              const next = event.target.value as 'en' | 'pa' | 'hi';
              setLanguage(next);
              setMessage('Language updated.');
            }}
          >
            <option value="en">English</option>
            <option value="pa">Punjabi</option>
            <option value="hi">Hindi</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Music languages</span>
          <select
            multiple
            value={me.musicLanguages ?? []}
            disabled={working}
            onChange={(event) =>
              void update({
                musicLanguages: [...event.currentTarget.selectedOptions].map(
                  (option) => option.value,
                ),
              })
            }
          >
            <option value="pa">Punjabi</option>
            <option value="hi">Hindi</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Artists you like (comma separated)</span>
          <input
            key={me.favouriteArtists?.join(',') ?? ''}
            defaultValue={me.favouriteArtists?.join(', ') ?? ''}
            disabled={working}
            onBlur={(event) => {
              const artists = event.currentTarget.value
                .split(',')
                .map((value) => value.trim())
                .filter(Boolean)
                .slice(0, 50);
              void update({ favouriteArtists: artists });
            }}
          />
        </label>
      </section>
