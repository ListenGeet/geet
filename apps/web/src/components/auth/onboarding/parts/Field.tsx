/* eslint-disable */
// @ts-nocheck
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
