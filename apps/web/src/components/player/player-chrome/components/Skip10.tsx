/* eslint-disable */
// @ts-nocheck
function Skip10({ direction }: { direction: 'back' | 'forward' }) {
  const back = direction === 'back';
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={back ? 'M7.05 7.05A7 7 0 1 1 5 12' : 'M16.95 7.05A7 7 0 1 0 19 12'} />
      <path d={back ? 'M7.5 3.5v3.6H4' : 'M16.5 3.5v3.6H20'} />
      <text
        x="12"
        y="15.2"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fill="currentColor"
        stroke="none"
      >
        10
      </text>
    </svg>
  );
}
