/* eslint-disable */
// @ts-nocheck
      <main className="public-page">
        <div className="empty-state">
          {error ? (
            <>
              <Image
                src={cdnAsset('/illustrations/no-results.svg')}
                alt=""
                width={240}
                height={200}
                unoptimized
              />
              <h2>We don't have that artist</h2>
              <p>Search Geet for songs and artists.</p>
              <Link className="btn btn-secondary" href="/search">
                <Icon icon={ArrowLeft} size={18} /> Search
              </Link>
            </>
          ) : (
            <p>Loading…</p>
          )}
        </div>
      </main>
