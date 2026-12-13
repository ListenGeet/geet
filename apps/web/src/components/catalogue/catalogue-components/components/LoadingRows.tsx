/* eslint-disable */
// @ts-nocheck
export function LoadingRows() {
  return (
    <div className="skeleton-list" role="status" aria-label="Loading songs" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <span className="skeleton-cover" />
          <span className="skeleton-copy">
            <i />
            <i />
          </span>
        </div>
      ))}
    </div>
  );
}
