/* eslint-disable */
// @ts-nocheck
          <div className="admin-promo-list">
            {promos.map((promo) => (
              <article key={promo.id}>
                <Image
                  src={cdnAsset(promo.imageUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={120}
                  height={50}
                  unoptimized
                />
                <div>
                  <strong>{promo.title}</strong>
                  <small>
                    {promo.active ? 'Active' : 'Off'} Â·{' '}
                    {promo.starts_at
                      ? new Date(promo.starts_at).toLocaleDateString()
                      : 'No start date'}
                  </small>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={() => editPromo(promo)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  type="button"
                  onClick={() => void deletePromo(promo)}
                >
                  Delete
                </button>
              </article>
            ))}
          </div>
