/* eslint-disable */
// @ts-nocheck
      <form className="admin-email-form" onSubmit={(event) => void save(event)}>
        <h2>New email</h2>
        <label>
          Type
          <select
            value={template}
            onChange={(event) => setTemplate(event.target.value as typeof template)}
          >
            <option value="marketing-announcement">Announcement</option>
            <option value="marketing-weekly">Weekly new songs</option>
          </select>
        </label>
        <label>
          Language
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="en">English</option>
            <option value="pa">Punjabi</option>
            <option value="hi">Hindi</option>
          </select>
        </label>
        <label>
          Subject <span>{subject.length}/60</span>
          <input
            required
            maxLength={60}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>
        <label>
          Preheader <span>{preheader.length}/90</span>
          <input
            maxLength={90}
            value={preheader}
            onChange={(event) => setPreheader(event.target.value)}
          />
        </label>
        {template === 'marketing-weekly' ? (
          <label>
            Three ready track IDs, comma separated
            <input
              required
              value={weeklyIds}
              onChange={(event) => setWeeklyIds(event.target.value)}
            />
          </label>
        ) : (
          <>
            <label>
              Kicker
              <input
                maxLength={24}
                value={kicker}
                onChange={(event) => setKicker(event.target.value)}
              />
            </label>
            <label>
              Hero image HTTPS URL
              <input
                required
                type="url"
                value={heroImage}
                onChange={(event) => setHeroImage(event.target.value)}
              />
            </label>
            <label>
              Image description
              <input value={heroAlt} onChange={(event) => setHeroAlt(event.target.value)} />
            </label>
          </>
        )}
        <label>
          Headline
          <input required value={headline} onChange={(event) => setHeadline(event.target.value)} />
        </label>
        <label>
          Body
          <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={5} />
        </label>
        <label>
          Button label
          <input
            maxLength={16}
            value={ctaLabel}
            onChange={(event) => setCtaLabel(event.target.value)}
          />
        </label>
        <label>
          Button link
          <input
            required
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
        </label>
        <label>
          Schedule
          <input
            type="datetime-local"
            value={when}
            onChange={(event) => setWhen(event.target.value)}
          />
        </label>
        <p>
          Will reach {fmt(audience)} people, about {days} days at the free tier.
        </p>
        {!postalReady ? (
          <p role="status" className="admin-alert">
            Add MARKETING_POSTAL_ADDRESS in the API environment before sending.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="admin-alert">
            {error}
          </p>
        ) : null}
        <div className="admin-actions">
          <button
            className="btn btn-secondary"
            type="button"
            disabled={busy || !postalReady}
            onClick={(event) => void save(event, 'test')}
          >
            Send test to me
          </button>
          <button className="btn btn-primary" disabled={busy || !postalReady}>
            {busy ? 'Savingâ€¦' : when ? 'Schedule' : 'Save draft'}
          </button>
        </div>
      </form>
