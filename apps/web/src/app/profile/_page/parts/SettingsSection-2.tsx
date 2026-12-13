/* eslint-disable */
// @ts-nocheck
      <section className="settings-section">
        <h2>Privacy and email</h2>
        <label className="field">
          <span className="field-label">Who can see what you’re listening to</span>
          <select
            value={me.showListening}
            disabled={working}
            onChange={(event) => void update({ showListening: event.target.value })}
          >
            <option value="friends">Friends</option>
            <option value="nobody">Nobody</option>
          </select>
        </label>
        <label className="field">
          <span className="field-label">Who can send me friend requests</span>
          <select
            value={me.acceptRequests}
            disabled={working}
            onChange={(event) => void update({ acceptRequests: event.target.value })}
          >
            <option value="everyone">Everyone</option>
            <option value="nobody">Nobody</option>
          </select>
        </label>
        <label className="settings-row">
          <span>Email news</span>
          <input
            type="checkbox"
            checked={me.emailNews}
            disabled={working}
            onChange={(event) => void update({ emailNews: event.target.checked })}
          />
        </label>
      </section>
