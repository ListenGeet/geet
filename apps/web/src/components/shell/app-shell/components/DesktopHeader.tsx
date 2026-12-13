/* eslint-disable */
// @ts-nocheck
function DesktopHeader({
  togglePanel,
  openNotifications,
  unreadNotifications = 0,
}: {
  togglePanel: () => void;
  openNotifications: () => void;
  unreadNotifications?: number;
}) {
  const router = useRouter();
  const { status } = useMe();
  const player = usePlayer();
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const playerRef = useRef(player);
  playerRef.current = player;
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const current = playerRef.current;
      if (window.innerWidth < 1024) return;
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      )
        return;
      if (event.key === '/' && search.current) {
        event.preventDefault();
        search.current.focus();
      }
      if (event.key === '?') {
        event.preventDefault();
        setShortcutOpen(true);
      }
      if (event.code === 'Space') {
        event.preventDefault();
        void current.toggle();
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (event.shiftKey) void current.next();
        else current.seek(current.currentTime + 5);
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.shiftKey) void current.previous();
        else current.seek(current.currentTime - 5);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        current.setVolume(current.volume + 0.05);
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        current.setVolume(current.volume - 0.05);
      }
      if (event.key.toLowerCase() === 'm') current.setVolume(current.muted ? 1 : 0);
      if (event.key.toLowerCase() === 'l' && !current.isSignedIn) current.openGate('favourite');
      if (event.key.toLowerCase() === 'q') {
        if (current.isSignedIn) current.showQueue(true);
        else current.openGate('playlist');
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  return (
    <>
      <header className="desktop-header">
        <button className="btn-icon header-history" aria-label="Back" onClick={() => router.back()}>
          <Icon icon={ArrowLeft} />
        </button>
        <button
          className="btn-icon header-history"
          aria-label="Forward"
          onClick={() => router.forward()}
        >
          <Icon icon={ArrowRight} />
        </button>
        <SearchControl inputRef={search} />
        <div className="header-spacer" />
        {status === 'guest' ? (
          <>
            <Link className="header-signin" href="/sign-in">
              Sign up
            </Link>
            <Link className="btn btn-primary btn-sm" href="/sign-in">
              Log in
            </Link>
          </>
        ) : (
          <>
            <button
              className="btn-icon header-bell-btn"
              aria-label="Notifications"
              onClick={openNotifications}
            >
              <Icon icon={Bell} />
              {unreadNotifications > 0 ? <span className="notification-dot" /> : null}
            </button>
            <AccountMenu />
          </>
        )}
        <button
          className="btn-icon panel-toggle"
          aria-label="Show information"
          onClick={togglePanel}
        >
          <Icon icon={Info} />
        </button>
      </header>
      {shortcutOpen ? (
        <div className="dialog-backdrop" onClick={() => setShortcutOpen(false)}>
          <section
            className="shortcuts-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="btn-icon dialog-close"
              aria-label="Close"
              onClick={() => setShortcutOpen(false)}
            >
              ×
            </button>
            <h2>Keyboard shortcuts</h2>
            <p>
              <kbd>Space</kbd> Play or pause
            </p>
            <p>
              <kbd>←</kbd> <kbd>→</kbd> Seek 5 seconds
            </p>
            <p>
              <kbd>Shift</kbd> + arrow Previous or next
            </p>
            <p>
              <kbd>M</kbd> Mute · <kbd>/</kbd> Search · <kbd>Q</kbd> Queue
            </p>
          </section>
        </div>
      ) : null}
    </>
  );
}
