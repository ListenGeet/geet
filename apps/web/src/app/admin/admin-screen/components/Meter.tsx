/* eslint-disable */
// @ts-nocheck
function Meter({
  label,
  used,
  cap,
  suffix,
}: {
  label: string;
  used: number;
  cap: number;
  suffix?: string;
}) {
  const percent = Math.min(100, cap ? (used / cap) * 100 : 0);
  return (
    <div className="admin-meter">
      <div>
        <strong>{label}</strong>
        <span>
          {size(used)} / {size(cap)}
          {suffix ? ` Â· ${suffix}` : ''}
        </span>
      </div>
      <progress
        value={used}
        max={cap}
        aria-label={`${label}: ${Math.round(percent)} percent`}
        className={percent > 90 ? 'is-danger' : ''}
      />
    </div>
  );
}
