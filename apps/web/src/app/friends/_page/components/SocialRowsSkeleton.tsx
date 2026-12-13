/* eslint-disable */
// @ts-nocheck
function SocialRowsSkeleton({ label }: { label: string }) {
  return (
    <div className="social-skeleton-list" role="status" aria-label={label} aria-busy="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div className="social-skeleton-row" key={index}>
          <span className="social-skeleton-avatar" />
          <span className="social-skeleton-copy">
            <i />
            <i />
          </span>
          <span className="social-skeleton-action" />
        </div>
      ))}
    </div>
  );
}
