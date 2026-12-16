/* eslint-disable */
// @ts-nocheck
function EmailAdmin({
  data,
  api,
  reload,
}: {
  data: Record<string, unknown>;
  api: ReturnType<typeof useMe>['api'];
  reload: () => void;
}) {
  const [template, setTemplate] = useState<'marketing-announcement' | 'marketing-weekly'>(
    'marketing-announcement',
  );
  const [language, setLanguage] = useState('en');
  const [subject, setSubject] = useState('');
  const [preheader, setPreheader] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('https://listengeet.com');
  const [heroImage, setHeroImage] = useState('');
  const [heroAlt, setHeroAlt] = useState('');
  const [kicker, setKicker] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Listen');
  const [weeklyIds, setWeeklyIds] = useState('');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const audience = Number(data.subscribers ?? 0);
  const days = Math.max(1, Math.ceil(audience / Math.max(1, Number(data.dailyCap ?? 50))));
  async function save(
    event: FormEvent,
    action: 'draft' | 'schedule' | 'test' = when ? 'schedule' : 'draft',
  ) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/emails', {
        method: 'POST',
        body: {
          action,
          template,
          language,
          subject,
          preheader,
          scheduledFor: when ? new Date(when).toISOString() : null,
          trackIds: weeklyIds
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean),
          content: { headline, body, heroImage, heroAlt, kicker, ctaLabel, ctaUrl: link },
        },
      });
      if (action === 'test') setError('Test email sent to your verified admin address.');
      else {
        reload();
        setSubject('');
        setHeadline('');
        setBody('');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Email could not be scheduled.');
    } finally {
      setBusy(false);
    }
  }
  const campaigns = (data.campaigns ?? []) as {
    id: string;
    subject: string;
    status: string;
    scheduled_for: string | null;
    created_at: string;
  }[];
  const postalReady = data.postalReady === true;
  return (
    <section>
      <h1>Emails</h1>
      <div className="admin-email-strip">
        <div>
          <strong>
            {fmt(Number(data.sentToday ?? 0))} / {fmt(Number(data.totalDailyCap ?? 100))}
          </strong>
          <span>emails sent today</span>
        </div>
        <div>
          <strong>{fmt(audience)}</strong>
          <span>opted-in subscribers</span>
        </div>
        <div>
          <strong>{fmt(Number(data.dailyCap ?? 50))}</strong>
          <span>daily marketing cap</span>
        </div>
        <div>
          <strong>{fmt(Number(data.suppressed ?? 0))}</strong>
          <span>suppressed</span>
        </div>
      </div>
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
      <h2>History</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td>{campaign.subject}</td>
                <td>{new Date(campaign.scheduled_for ?? campaign.created_at).toLocaleString()}</td>
                <td>{campaign.status}</td>
                <td>
                  {campaign.status === 'scheduled' ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      onClick={() =>
                        void api('/api/admin/emails', {
                          method: 'DELETE',
                          body: { id: campaign.id },
                        })
                          .then(reload)
                          .catch((cause) => setError(String(cause)))
                      }
                    >
                      Cancel send
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
