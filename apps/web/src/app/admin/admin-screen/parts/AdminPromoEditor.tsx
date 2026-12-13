/* eslint-disable */
// @ts-nocheck
            <div className="admin-promo-editor">
              <form onSubmit={(event) => void savePromo(event)}>
                <h2>
                  {promos.some((promo) => promo.id === promoDraft.id) ? 'Edit promo' : 'New promo'}
                </h2>
                <label>
                  Image Â· JPG, PNG or WebP, up to 2 MB
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setPromoFile(file);
                      if (file)
                        setPromoDraft((current) =>
                          current ? { ...current, imageUrl: URL.createObjectURL(file) } : current,
                        );
                    }}
                  />
                </label>
                <label>
                  Kicker
                  <input
                    maxLength={24}
                    value={promoDraft.kicker}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, kicker: event.target.value })
                    }
                  />
                </label>
                <label>
                  Title
                  <input
                    required
                    maxLength={60}
                    value={promoDraft.title}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, title: event.target.value })
                    }
                  />
                </label>
                <label>
                  Button label
                  <input
                    maxLength={16}
                    value={promoDraft.buttonLabel}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, buttonLabel: event.target.value })
                    }
                  />
                </label>
                <label>
                  Link
                  <input
                    required
                    value={promoDraft.link}
                    onChange={(event) => setPromoDraft({ ...promoDraft, link: event.target.value })}
                    placeholder="/artist/name or https://â€¦"
                  />
                </label>
                <div className="admin-date-fields">
                  <label>
                    Starts
                    <input
                      type="datetime-local"
                      value={promoDraft.startsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, startsAt: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Ends
                    <input
                      type="datetime-local"
                      value={promoDraft.endsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, endsAt: event.target.value })
                      }
                    />
                  </label>
                </div>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={promoDraft.active}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, active: event.target.checked })
                    }
                  />
                  Active
                </label>
                <div className="admin-actions">
                  <button className="btn btn-primary" type="submit" disabled={promoSaving}>
                    {promoSaving ? 'Savingâ€¦' : 'Save'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => setPromoDraft(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
              <div>
                <h2>Live preview</h2>
                {promoDraft.imageUrl ? (
                  <PromoBanner
                    promos={[
                      {
                        id: promoDraft.id,
                        kicker: promoDraft.kicker || 'FEATURED',
                        title: promoDraft.title || 'Promo title',
                        buttonLabel: promoDraft.buttonLabel,
                        imageUrl: promoDraft.imageUrl,
                        link: promoDraft.link || '/',
                      },
                    ]}
                  />
                ) : (
                  <div className="admin-promo-empty">Choose an image to preview the banner.</div>
                )}
              </div>
            </div>
