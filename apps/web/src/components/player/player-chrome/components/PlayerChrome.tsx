/* eslint-disable */
// @ts-nocheck
export function PlayerChrome() {
  const player = usePlayer();
  const { api, status, me } = useMe();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [playlists, setPlaylists] = useState<{ id: string; name: string; kind: string }[]>([]);
  const [actionMessage, setActionMessage] = useState('');
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [jamStarting, setJamStarting] = useState(false);

  const startJam = async () => {
    if (status !== 'ready') {
      router.push('/jam');
      return;
    }
    setJamStarting(true);
    try {
      const jam = await api<{ id: string }>('/api/jams', {
        method: 'POST',
        body: { trackId: player.track?.id },
      });
      router.push(`/jam/${jam.id}`);
    } catch {
      window.dispatchEvent(new CustomEvent('geet:toast', { detail: 'Could not start a jam.' }));
    } finally {
      setJamStarting(false);
    }
  };

  useEffect(() => {
    if (!player.fullOpen || !me?.keepScreenAwake || !('wakeLock' in navigator)) return;
    const controller = new AbortController();
    void (
      navigator as Navigator & {
        wakeLock: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      }
    ).wakeLock
      .request('screen')
      .then((lock) => {
        if (controller.signal.aborted) void lock.release();
        else controller.signal.addEventListener('abort', () => void lock.release(), { once: true });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [me?.keepScreenAwake, player.fullOpen]);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);

  useEffect(() => {
    if (sleepMinutes === null || !player.isPlaying) return;
    if (sleepMinutes === -1) {
      const end = player.isPreview ? 40 : player.duration;
      const remaining = end - player.currentTime;
      if (remaining <= 0) {
        void player.toggle();
        setSleepMinutes(null);
        return;
      }
      const timer = window.setTimeout(() => {
        void player.toggle();
        setSleepMinutes(null);
      }, remaining * 1000);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => void player.toggle(), sleepMinutes * 60_000);
    return () => window.clearTimeout(timer);
  }, [sleepMinutes, player.isPlaying, player.toggle]);

  useEffect(() => {
    if (sleepMinutes !== -1 || !player.isPlaying) return;
    const end = player.isPreview ? 40 : player.duration;
    if (end <= 0 || player.currentTime < end - 0.25) return;
    void player.toggle();
    setSleepMinutes(null);
  }, [
    sleepMinutes,
    player.isPlaying,
    player.currentTime,
    player.duration,
    player.isPreview,
    player.toggle,
  ]);

  useEffect(() => {
    if (!player.fullOpen && !player.queueOpen) return;
    const close = (event: KeyboardEvent) =>
      event.key === 'Escape' && (player.showFull(false), player.showQueue(false));
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [player]);

  if (!player.track) return null;
  const track = player.track;
  const max = player.isPreview ? 40 : player.duration || (track.durationMs ?? 0) / 1000;

  async function openPlaylists() {
    if (status !== 'ready') {
      player.openGate('favourite');
      return;
    }
    try {
      const result = await api<{ items: { id: string; name: string; kind: string }[] }>(
        '/api/playlists',
      );
      setPlaylists(result.items.filter((item) => item.kind === 'user'));
      setPlaylistOpen(true);
    } catch {
      setActionMessage('Could not load your playlists.');
    }
  }
  async function addToPlaylist(id: string) {
    try {
      await api(`/api/playlists/${id}/tracks`, { method: 'POST', body: { trackId: track.id } });
      setPlaylistOpen(false);
      setActionMessage('Added to playlist.');
    } catch {
      setActionMessage('Could not add this song.');
    }
  }
  async function downloadTrack() {
    if (status !== 'ready') {
      player.openGate('favourite');
      return;
    }
    try {
      setDownloadProgress(0);
      const result = await api<{ url: string }>(`/api/downloads/${track.id}`);
      await saveOffline(track, result.url, (percent) => {
        setDownloadProgress(percent);
        setActionMessage(percent < 100 ? `Saving · ${percent}%` : 'Saved for offline listening.');
      });
    } catch {
      setDownloadProgress(null);
      setActionMessage('Could not save this song.');
    }
  }

  return (
    <>
      <div className="mini-player" aria-label="Mini player">
        <div
          className="mini-progress"
          style={{ width: `${max ? Math.min(100, (player.currentTime / max) * 100) : 0}%` }}
        />
        <button
          className="mini-main"
          onClick={() => player.showFull(true)}
          aria-label={`Open ${track.title} in full player`}
        >
          <Cover track={track} />
          <span className="mini-copy">
            <strong>{track.title}</strong>
            <span>
              {track.artist}
              {player.isPreview ? ' · Preview' : ''}
            </span>
          </span>
        </button>
        <FavoriteButton track={track} onGuestClick={() => player.openGate('favourite')} />
        <button
          className="play-control mini-play"
          aria-label={player.isPlaying ? 'Pause' : 'Play'}
          onClick={() => void player.toggle()}
        >
          {player.isPlaying ? <Icon icon={Pause} /> : <Icon icon={Play} />}
        </button>
      </div>
      <div className="desktop-player">
        <div className="desktop-track">
          <button className="desktop-track-open" onClick={() => player.showFull(true)}>
            <Cover track={track} size={56} />
            <span>
              <strong>{track.title}</strong>
              <small>{track.artist}</small>
            </span>
          </button>
          <FavoriteButton track={track} onGuestClick={() => player.openGate('favourite')} />
          <button
            className="btn-icon"
            aria-label="Add to playlist"
            onClick={() => void openPlaylists()}
          >
            <Icon icon={PlusCircle} />
          </button>
        </div>
        <div className="desktop-controls">
          <Transport />
          <div className="desktop-scrub">
            <span>{timeLabel(player.currentTime)}</span>
            <input
              aria-label="Seek"
              type="range"
              min={0}
              max={max || 40}
              step={0.1}
              value={Math.min(player.currentTime, max || 40)}
              onChange={(event) => player.seek(Number(event.target.value))}
            />
            <span>{player.isPreview ? '0:40' : timeLabel(max)}</span>
          </div>
        </div>
        <div className="desktop-actions">
          {me?.showLyrics !== false ? (
            <button
              className="btn-icon"
              aria-label="Lyrics"
              onClick={() => void player.showLyrics()}
            >
              <Icon icon={MicrophoneStage} />
            </button>
          ) : null}
          <button className="btn-icon" aria-label="Queue" onClick={() => player.showQueue(true)}>
            <Icon icon={Queue} />
          </button>
          <button
            className="btn-icon"
            type="button"
            aria-label="Start a jam"
            title="Start a jam with this song"
            disabled={jamStarting}
            onClick={() => void startJam()}
          >
            <Icon icon={UsersThree} />
          </button>
          <button
            className="btn-icon desktop-download-button"
            aria-label={
              readOffline().some((item) => item.id === track.id) ? 'Download saved' : 'Download'
            }
            onClick={() => void downloadTrack()}
          >
            <Icon icon={DownloadSimple} />
          </button>
          <button
            className="btn-icon desktop-volume-button"
            aria-label={player.muted ? 'Unmute' : 'Mute'}
            onClick={() => player.setVolume(player.muted ? 1 : 0)}
          >
            <Icon icon={player.muted ? SpeakerX : SpeakerHigh} />
          </button>
          <input
            className="volume-range"
            aria-label="Volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={player.volume}
            onChange={(event) => player.setVolume(Number(event.target.value))}
          />
          <button
            className="btn-icon"
            aria-label="Expand player"
            onClick={() => player.showFull(true)}
          >
            <Icon icon={ArrowsOut} />
          </button>
        </div>
      </div>

      {player.fullOpen && (
        <div
          className="fullplayer-backdrop"
          role="presentation"
          onClick={() => player.showFull(false)}
        >
          <section
            className="fullplayer"
            role="dialog"
            aria-modal="true"
            aria-label={`Now playing ${track.title}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="fullplayer-top">
              <button
                className="btn-icon"
                aria-label="Close player"
                onClick={() => player.showFull(false)}
              >
                <Icon icon={CaretDown} />
              </button>
              <div>
                <small>Now playing</small>
              </div>
              <div className="fullplayer-top-actions">
                <SleepTimerButton sleepMinutes={sleepMinutes} setSleepMinutes={setSleepMinutes} />
                <div className="player-menu-wrap">
                  <button
                    className="btn-icon"
                    aria-label="Player menu"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((value) => !value)}
                  >
                    <Icon icon={DotsThree} />
                  </button>
                  {menuOpen && (
                    <div className="menu player-menu">
                      <button
                        className="menu-item"
                        onClick={() => {
                          player.showQueue(true);
                          setMenuOpen(false);
                        }}
                      >
                        Queue
                      </button>
                      {me?.showLyrics !== false ? (
                        <button
                          className="menu-item"
                          onClick={() => {
                            void player.showLyrics();
                            setMenuOpen(false);
                          }}
                        >
                          Lyrics
                        </button>
                      ) : null}
                      <button
                        className="menu-item"
                        onClick={() => {
                          void openPlaylists();
                          setMenuOpen(false);
                        }}
                      >
                        Add to playlist
                      </button>
                      <button
                        className="menu-item"
                        onClick={() => {
                          void downloadTrack();
                          setMenuOpen(false);
                        }}
                      >
                        Download
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </header>
            {player.lyricsOpen && player.lyrics ? (
              <LyricsView />
            ) : (
              <div className="fullplayer-body">
                <div className="fullplayer-art">
                  <Cover track={track} size={420} />
                </div>
                <div className="fullplayer-info">
                  <div className="fullplayer-title">
                    <div>
                      <h2>{track.title}</h2>
                      <Link
                        href={`/artist/${encodeURIComponent(track.artists?.[0]?.id ?? track.artist)}`}
                      >
                        {track.artist}
                      </Link>
                    </div>
                    <FavoriteButton
                      track={track}
                      onGuestClick={() => player.openGate('favourite')}
                    />
                  </div>
                  <ProgressBar
                    currentTime={player.currentTime}
                    duration={max}
                    isPreview={player.isPreview}
                    seek={player.seek}
                  />
                  <Transport size="large" />
                  <div className="fullplayer-volume">
                    <button
                      className="btn-icon"
                      aria-label={player.muted ? 'Unmute' : 'Mute'}
                      onClick={() => player.setVolume(player.muted ? 1 : 0)}
                    >
                      <Icon icon={player.muted ? SpeakerX : SpeakerHigh} />
                    </button>
                    <input
                      aria-label="Volume"
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={player.volume}
                      onChange={(event) => player.setVolume(Number(event.target.value))}
                    />
                    <span>{Math.round(player.volume * 100)}%</span>
                    {me?.showLyrics !== false ? (
                      <button
                        className="btn-icon"
                        aria-label="Lyrics"
                        onClick={() => void player.showLyrics()}
                      >
                        <Icon icon={MicrophoneStage} />
                      </button>
                    ) : null}
                  </div>
                  <div className="fullplayer-discovery">
                    {me?.showLyrics !== false ? <LyricsPreview /> : null}
                    <UpNext />
                  </div>
                  {sleepMinutes !== null && sleepMinutes >= 0 && (
                    <p className="sleep-note">Sleep timer · {sleepMinutes} min</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {player.queueOpen && (
        <div className="sheet-backdrop" role="presentation" onClick={() => player.showQueue(false)}>
          <section
            className="queue-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Queue"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2>Queue</h2>
              <button
                className="btn-icon"
                aria-label="Close queue"
                onClick={() => player.showQueue(false)}
              >
                <Icon icon={X} />
              </button>
            </header>
            <p className="queue-section-label">Now playing</p>
            <QueueTrack track={track} active />
            <p className="queue-section-label">Next in queue</p>
            {player.queue.slice(player.index + 1).map((item) => (
              <QueueTrack
                track={item}
                key={item.id}
                onClick={() => void player.playTrack(item, player.queue, player.source)}
              />
            ))}
            {player.queue.length <= player.index + 1 && (
              <p className="queue-empty">The queue is empty</p>
            )}
          </section>
        </div>
      )}
      {playlistOpen ? (
        <div className="sheet-backdrop" role="presentation" onClick={() => setPlaylistOpen(false)}>
          <section
            className="queue-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Add to playlist"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <h2>Add to playlist</h2>
              <button
                className="btn-icon"
                aria-label="Close"
                onClick={() => setPlaylistOpen(false)}
              >
                <Icon icon={X} />
              </button>
            </header>
            {playlists.length ? (
              playlists.map((item) => (
                <button
                  className="menu-item"
                  key={item.id}
                  onClick={() => void addToPlaylist(item.id)}
                >
                  {item.name}
                </button>
              ))
            ) : (
              <p>Create a playlist in Your Library first.</p>
            )}
            <Link href="/library">Open Library</Link>
          </section>
        </div>
      ) : null}
      {actionMessage ? (
        <div
          className="player-status"
          role="status"
          onClick={() => {
            setActionMessage('');
            setDownloadProgress(null);
          }}
        >
          {downloadProgress !== null && downloadProgress < 100 ? (
            <svg
              className="download-ring"
              viewBox="0 0 24 24"
              role="img"
              aria-label={`${downloadProgress}%`}
            >
              <circle className="download-ring-track" cx="12" cy="12" r="9" />
              <circle
                className="download-ring-value"
                cx="12"
                cy="12"
                r="9"
                strokeDasharray="56.55"
                strokeDashoffset={56.55 * (1 - downloadProgress / 100)}
              />
            </svg>
          ) : null}
          {actionMessage}
        </div>
      ) : null}
    </>
  );
}
