/* eslint-disable */
// @ts-nocheck
              <div className="admin-edit-fields">
                <label>
                  Title
                  <input id="edit-title" defaultValue={selectedTrack.title} />
                </label>
                <label>
                  Artist
                  <input id="edit-artist" defaultValue={selectedTrack.artist} />
                </label>
                <label>
                  Album
                  <input id="edit-album" defaultValue={selectedTrack.album ?? ''} />
                </label>
                <label>
                  Language
                  <input id="edit-language" defaultValue={selectedTrack.language ?? ''} />
                </label>
                <label>
                  Genre
                  <input id="edit-genre" defaultValue={selectedTrack.genre ?? ''} />
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    const value = (id: string) =>
                      (document.getElementById(id) as HTMLInputElement).value;
                    void post('/api/admin/tracks', 'PATCH', {
                      trackId: selectedTrack.id,
                      title: value('edit-title'),
                      artist: value('edit-artist'),
                      album: value('edit-album') || null,
                      language: value('edit-language') || null,
                      genre: value('edit-genre') || null,
                    });
                  }}
                >
                  Save changes
                </button>
              </div>
