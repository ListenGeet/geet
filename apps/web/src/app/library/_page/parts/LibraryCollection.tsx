/* eslint-disable */
// @ts-nocheck
            <button
              className="library-collection library-collection-favorites"
              onClick={() => setTab('Favourites')}
            >
              <span className="library-collection-icon">
                <Icon icon={Heart} size={22} on />
              </span>
              <span className="library-collection-copy">
                <strong>Liked songs</strong>
                <small>{favourites.length} saved tracks</small>
              </span>
              {favoriteTracks[0] ? (
                <Image
                  src={cdnAsset(favoriteTracks[0].coverUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={58}
                  height={58}
                  unoptimized
                />
              ) : (
                <span className="library-collection-art library-art-heart">
                  <Icon icon={Heart} size={25} on />
                </span>
              )}
            </button>
