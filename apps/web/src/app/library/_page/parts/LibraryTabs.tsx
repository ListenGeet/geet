/* eslint-disable */
// @ts-nocheck
      <nav className="library-tabs" aria-label="Library sections">
        {TABS.map((item) => (
          <button
            key={item}
            className={`chip ${tab === item ? 'chip-selected' : ''}`}
            aria-pressed={tab === item}
            onClick={() => setTab(item)}
          >
            {item}
            <span className="library-tab-count">
              {item === 'Playlists'
                ? playlists.length
                : item === 'Favourites'
                  ? favourites.length
                  : item === 'Downloads'
                    ? downloads.length
                    : history.length}
            </span>
          </button>
        ))}
      </nav>
