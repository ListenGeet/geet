/* eslint-disable */
// @ts-nocheck
      <section className="settings-section">
        <h2>Playback</h2>
        <label className="settings-row">
          <span>Autoplay similar songs</span>
          <input
            type="checkbox"
            checked={me.autoplaySimilar}
            disabled={working}
            onChange={(event) => void update({ autoplaySimilar: event.target.checked })}
          />
        </label>
        <label className="settings-row">
          <span>Show lyrics in the player</span>
          <input
            type="checkbox"
            checked={me.showLyrics}
            disabled={working}
            onChange={(event) => void update({ showLyrics: event.target.checked })}
          />
        </label>
        <label className="settings-row">
          <span>Keep screen awake in the full player</span>
          <input
            type="checkbox"
            checked={me.keepScreenAwake}
            disabled={working}
            onChange={(event) => void update({ keepScreenAwake: event.target.checked })}
          />
        </label>
      </section>
