/* eslint-disable */
// @ts-nocheck
                            <div className="friend-options-menu" role="menu">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(event) => {
                                  event.currentTarget.closest('details')?.removeAttribute('open');
                                  void handleRemoveFriend(f.id, name);
                                }}
                              >
                                Remove friend
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(event) => {
                                  event.currentTarget.closest('details')?.removeAttribute('open');
                                  void handleBlockUser(f.id, name);
                                }}
                              >
                                Block
                              </button>
                            </div>
