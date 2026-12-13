/* eslint-disable */
// @ts-nocheck
    <main className="onboard">
      <Progress step={step} />

      {step === 1 ? (
        <section>
          <h1>Pick a username</h1>
          <p className="onboard-lede">Friends find you by this.</p>
          <label className="field">
            <span className="field-label">Username</span>
            <span className="field-prefixed">
              <span aria-hidden="true">@</span>
              <input
                value={username}
                onChange={(e) => {
                  setTouched(true);
                  setUsername(e.target.value.toLowerCase());
                }}
                maxLength={21}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                aria-invalid={check.state === 'bad'}
                aria-describedby="username-hint"
              />
            </span>
            <span
              id="username-hint"
              className={`field-hint ${check.state === 'bad' ? 'bad' : ''}`}
              aria-live="polite"
            >
              {check.message || '3 to 20 characters: a to z, 0 to 9, underscore, dot.'}
            </span>
          </label>
          {error ? <p className="onboard-error">{error}</p> : null}
          <Button loading={busy} disabled={!nameReady} onClick={() => void saveUsername()}>
            Next
          </Button>
        </section>
      ) : null}

      {step === 2 ? (
        <section>
          <h1>Your languages</h1>
          <p className="onboard-lede">Home gets better straight away.</p>
          <div className="tiles" role="group" aria-label="Languages">
            {LANGUAGE_TILES.map((t) => (
              <button
                key={t.code}
                type="button"
                lang={t.lang}
                className={`tile ${languages.includes(t.code) ? 'on' : ''}`}
                aria-pressed={languages.includes(t.code)}
                onClick={() => toggle(languages, setLanguages, t.code)}
              >
                {t.label}
              </button>
            ))}
          </div>
          {error ? <p className="onboard-error">{error}</p> : null}
          <div className="onboard-actions">
            <Button loading={busy} onClick={() => void saveLanguages()}>
              Next
            </Button>
            <Button variant="text" disabled={busy} onClick={() => setStep(3)}>
              Skip
            </Button>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section>
          <h1>Pick a few artists</h1>
          {artists === null ? (
            <p className="onboard-lede">Loading…</p>
          ) : artists.length === 0 ? (
            <p className="onboard-lede">Artists show up here once songs are added.</p>
          ) : (
            <div className="artists" role="group" aria-label="Artists">
              {artists.map((a) => {
                const on = picked.includes(a.artist);
                return (
                  <button
                    key={a.artistKey}
                    type="button"
                    className={`artist ${on ? 'on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(picked, setPicked, a.artist)}
                  >
                    <span className="artist-disc">
                      {on ? (
                        <Icon icon={Check} on size={28} />
                      ) : (
                        a.artist.trim().charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className="artist-name">{a.artist}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="switch-row">
            <div>
              <div id="news-label">Send me news about new songs and features</div>
              <div className="field-hint">About twice a month. Unsubscribe any time.</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={news}
              aria-labelledby="news-label"
              className={`switch ${news ? 'on' : ''}`}
              onClick={() => setNews((v) => !v)}
            >
              <span />
            </button>
          </div>
          {error ? <p className="onboard-error">{error}</p> : null}
          <div className="onboard-actions">
            <Button loading={busy} onClick={() => void finish(true)}>
              Done
            </Button>
            <Button variant="text" disabled={busy} onClick={() => void finish(false)}>
              Skip
            </Button>
          </div>
        </section>
      ) : null}
    </main>
