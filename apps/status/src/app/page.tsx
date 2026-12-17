import { liveSnapshot } from '@/lib/snapshot';
import { dayStatus, statusHeadline, statusLabel } from '@/lib/summary';
import { cdnAsset } from '@/lib/cdn';

export const dynamic = 'force-dynamic';

function formatTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

export default async function StatusPage() {
  const snapshot = await liveSnapshot();
  return (
    <main className="wrap">
      <header className="top">
        <a className="brand" href="https://listengeet.com">
          <img
            src={cdnAsset('/brand/geet-wordmark-white-bars.png')}
            alt="Geet"
            width="92"
            height="30"
          />
        </a>
        <a className="link" href="https://listengeet.com">
          Open Geet
        </a>
      </header>

      <section className={`banner banner-${snapshot.overall}`} aria-live="polite">
        <span className={`dot dot-${snapshot.overall}`} aria-hidden="true" />
        <h1>{statusHeadline(snapshot.overall)}</h1>
        <p>Checked {formatTime(snapshot.generatedAt)} UTC. This page refreshes every minute.</p>
      </section>

      <section aria-label="Components" className="list">
        {snapshot.components.map((component) => (
          <article className="item" key={component.target.id}>
            <div className="row">
              <div>
                <h2>{component.target.name}</h2>
                <p className="muted">{component.target.description}</p>
              </div>
              <span className={`pill pill-${component.result.status}`}>
                {statusLabel(component.result.status)}
              </span>
            </div>
            {component.result.reason ? <p className="reason">{component.result.reason}</p> : null}
            <div
              className="bars"
              role="img"
              aria-label={`Last 90 days for ${component.target.name}`}
            >
              {component.days.map((day) => (
                <span
                  className={`bar bar-${dayStatus(day.bucket)}`}
                  key={day.day}
                  title={`${day.day}: ${dayStatus(day.bucket)}`}
                />
              ))}
            </div>
            <p className="meta">
              <span>
                {component.uptime90 === null
                  ? 'No history yet'
                  : `${component.uptime90}% uptime, 90 days`}
              </span>
              <span>
                {component.result.latencyMs === null ? '' : `${component.result.latencyMs} ms now`}
              </span>
            </p>
          </article>
        ))}
      </section>

      <footer className="foot">
        <p>
          Something not listed here? Email support or{' '}
          <a href="https://github.com/listengeet/geet/issues">open an issue</a>. Past incidents are
          kept as{' '}
          <a href="https://github.com/listengeet/geet/issues?q=label%3Aincident">GitHub issues</a>.
        </p>
        <p>
          <a href="/api/status">JSON status</a>
        </p>
      </footer>
    </main>
  );
}
