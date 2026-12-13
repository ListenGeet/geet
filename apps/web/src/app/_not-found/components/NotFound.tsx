/* eslint-disable */
// @ts-nocheck
export default function NotFound() {
  return (
    <main className="public-page">
      <EmptyState
        title="We couldn't find that page"
        sentence="Check the address, or go back to the songs."
        image={cdnAsset('/illustrations/error.svg')}
        action={
          <Link className="btn btn-secondary" href="/">
            Go to Home
          </Link>
        }
      />
    </main>
  );
}
