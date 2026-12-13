/* eslint-disable */
// @ts-nocheck
        <div className="assistant-picker">
          <label htmlFor="assistant-playlist">Add to playlist</label>
          <select
            id="assistant-playlist"
            value={picker.selected}
            onChange={(event) => setPicker({ ...picker, selected: event.target.value })}
          >
            <option value="">Choose a playlist</option>
            {playlists.map((playlist) => (
              <option key={playlist.id} value={playlist.id}>
                {playlist.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!picker.selected}
            onClick={() => void confirmAdd()}
          >
            Add
          </button>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close playlist picker"
            onClick={() => setPicker(null)}
          >
            <Icon icon={X} />
          </button>
        </div>
