/* eslint-disable */
// @ts-nocheck
            <div className="tab-strip">
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'now' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('now')}
              >
                Now playing
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'favorites' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('favorites')}
              >
                Favourites
              </button>
              <button
                type="button"
                className={`tab-btn ${pickerTab === 'search' ? 'tab-btn-active' : ''}`}
                onClick={() => setPickerTab('search')}
              >
                Search
              </button>
            </div>
