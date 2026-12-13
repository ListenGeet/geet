/* eslint-disable */
// @ts-nocheck
    <main className="page jam-hub-page">
      <header className="page-header jam-hub-heading">
        <span className="social-page-eyebrow">LISTEN TOGETHER</span>
        <h1>Jams</h1>
        <p className="page-sub">A shared room for the songs you love.</p>
      </header>

      <div className="jam-hub-card jam-start-card">
        <span className="jam-card-mark">
          <Icon icon={UsersThree} size={25} />
        </span>
        <span className="jam-card-kicker">HOST A SESSION</span>
        <h2>Start a jam</h2>
        <p>You’ll be the host. Invite up to seven friends and listen in sync.</p>
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={loading}
          onClick={handleStartJam}
        >
          {loading ? 'Starting…' : 'Start a jam'}
        </button>
      </div>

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
    </main>
