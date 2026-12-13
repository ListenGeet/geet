/* eslint-disable */
// @ts-nocheck
export function SignInGate({ open, reason = 'preview', onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const back = encodeURIComponent(pathname || '/');
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="gate-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // the scrim is the dialog's own box
      }}
    >
      <div className="sheet-body">
        <span className="sheet-handle" aria-hidden="true" />
        <Equalizer size={40} />
        <h2 id="gate-title" className="sheet-title">
          {GATE_TITLES[reason]}
        </h2>
        <p className="sheet-text">
          Sign in free to hear full songs, build playlists and listen with friends.
        </p>
        <div className="sheet-actions">
          <Link className="btn btn-primary" href={`/sign-in?redirect_url=${back}`}>
            Sign in
          </Link>
          <Link className="btn btn-secondary" href={`/sign-up?redirect_url=${back}`}>
            Create account
          </Link>
          <button type="button" className="btn btn-text" onClick={onClose}>
            Keep browsing
          </button>
        </div>
      </div>
    </dialog>
  );
}
