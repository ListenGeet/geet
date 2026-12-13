/* eslint-disable */
// @ts-nocheck
function LyricsPreview() {
  const player = usePlayer();
  useEffect(() => {
    void player.loadLyrics();
  }, [player.track?.id, player.loadLyrics]);

  const synced = player.lyrics?.synced;
  const active = synced?.length
    ? Math.max(
        0,
        synced.reduce(
          (found, item, index) => (item.t_ms <= player.currentTime * 1000 ? index : found),
          -1,
        ),
      )
    : 0;
  const lines = synced?.length
    ? synced.slice(active, active + 3).map(({ line }) => line)
    : (player.lyrics?.plain?.split('\n').filter(Boolean).slice(0, 3) ?? []);
  if (player.lyricsLoading) {
    return (
      <div className="lyrics-preview" aria-live="polite" aria-busy="true">
        <span className="discovery-label">Lyrics</span>
        <span className="lyrics-preview-lines lyrics-preview-status lyrics-preview-loading">
          <LoadingSpinner />
          Loading lyrics…
        </span>
      </div>
    );
  }
  if (!lines.length) {
    return (
      <div className="lyrics-preview lyrics-preview-unavailable">
        <span className="discovery-label">Lyrics</span>
        <span className="lyrics-preview-lines lyrics-preview-status">
          Lyrics aren’t available for this song yet.
        </span>
      </div>
    );
  }
  return (
    <button className="lyrics-preview" onClick={() => void player.showLyrics()}>
      <span className="discovery-label">Lyrics</span>
      <span className="lyrics-preview-lines">
        {lines.length ? lines.map((line, index) => <span key={index}>{line}</span>) : 'Find lyrics'}
      </span>
      <span className="lyrics-preview-link">Tap for full lyrics</span>
    </button>
  );
}
