/* eslint-disable */
// @ts-nocheck
            <button
              className="library-collection library-collection-downloads"
              onClick={() => setTab('Downloads')}
            >
              <span className="library-collection-icon">
                <Icon icon={DownloadSimple} size={22} />
              </span>
              <span className="library-collection-copy">
                <strong>Downloads</strong>
                <small>{downloads.length} on this device</small>
              </span>
              {downloads[0] ? (
                <Image
                  src={cdnAsset(downloads[0].coverUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={58}
                  height={58}
                  unoptimized
                />
              ) : (
                <span className="library-collection-art library-art-download">
                  <Icon icon={DownloadSimple} size={25} />
                </span>
              )}
            </button>
