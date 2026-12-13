/* eslint-disable */
// @ts-nocheck
function SocialLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="social-load-error" role="alert">
      <p>{message}</p>
      <button type="button" className="btn btn-secondary btn-xs" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
