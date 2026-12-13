/* eslint-disable */
// @ts-nocheck
      <div className="jam-hub-card jam-join-card">
        <span className="jam-card-kicker">HAVE AN INVITE?</span>
        <h2>Join with a code</h2>
        <p>Enter the 6-character code shared by your friend.</p>

        <form onSubmit={handleJoinByCode} className="join-code-form">
          <input
            type="text"
            className="field-input code-input"
            placeholder="ABC123"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect="off"
          />
          <button
            type="submit"
            className="btn btn-secondary btn-block"
            disabled={loading || !code.trim()}
          >
            Join jam
          </button>
        </form>

        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </div>
