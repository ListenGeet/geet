/* eslint-disable */
// @ts-nocheck
function AskTab({ active, label }: { active: boolean; label: string }) {
  return (
    <span className="tab-icon" aria-label={label}>
      <AskMark />
      {active ? <span className="active-tab-bar" /> : null}
    </span>
  );
}
