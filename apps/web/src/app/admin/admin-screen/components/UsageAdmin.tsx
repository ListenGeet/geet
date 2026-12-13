/* eslint-disable */
// @ts-nocheck
function UsageAdmin({ data }: { data: Record<string, unknown> }) {
  const usage = (data.usage ?? []) as {
    day: string;
    plays: number;
    uploads: number;
    ai_count: number;
  }[];
  const topTracks = (data.topTracks ?? []) as {
    id: string;
    title: string;
    artist: string;
    plays: number;
  }[];
  const max = Math.max(1, ...usage.map((row) => Number(row.plays ?? 0)));
  return (
    <section>
      <h1>Usage</h1>
      <h2>Plays per day</h2>
      <div className="admin-chart" role="img" aria-label="Plays per day for the last 30 days">
        {[...usage].reverse().map((row) => (
          <div key={row.day} title={`${row.day}: ${row.plays} plays`}>
            <span style={{ height: `${Math.max(2, (Number(row.plays ?? 0) / max) * 100)}%` }} />
            <small>{new Date(row.day).getDate()}</small>
          </div>
        ))}
      </div>
      <h2>Top tracks</h2>
      <ol className="admin-top-tracks">
        {topTracks.map((track) => (
          <li key={track.id}>
            <span>
              {track.title} Â· {track.artist}
            </span>
            <strong>{fmt(track.plays)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
