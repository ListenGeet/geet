/* eslint-disable */
// @ts-nocheck
function Progress({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="progress" role="img" aria-label={`Step ${step} of 3`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= step ? 'on' : ''} />
      ))}
    </div>
  );
}
