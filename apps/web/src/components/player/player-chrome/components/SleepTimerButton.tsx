/* eslint-disable */
// @ts-nocheck
function SleepTimerButton({
  sleepMinutes,
  setSleepMinutes,
}: {
  sleepMinutes: number | null;
  setSleepMinutes: (value: number | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const choose = (value: number | null) => {
    setSleepMinutes(value);
    setOpen(false);
  };
  return (
    <div className="player-menu-wrap">
      <button
        className={`btn-icon ${sleepMinutes !== null ? 'is-on' : ''}`}
        aria-label="Sleep timer"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon icon={Moon} />
      </button>
      {open && (
        <div className="menu player-menu">
          <strong>Sleep timer</strong>
          {[15, 30, 45, 60].map((minutes) => (
            <button className="menu-item" key={minutes} onClick={() => choose(minutes)}>
              {minutes} min
            </button>
          ))}
          <button className="menu-item" onClick={() => choose(-1)}>
            End of this song
          </button>
          <button className="menu-item" onClick={() => choose(null)}>
            Off
          </button>
        </div>
      )}
    </div>
  );
}
