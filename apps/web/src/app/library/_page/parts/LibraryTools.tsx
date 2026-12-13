/* eslint-disable */
// @ts-nocheck
        <div className="library-tools">
          <label className="library-sort-control">
            <span>Sort by</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="recent">Recently added</option>
              <option value="name">Name</option>
            </select>
          </label>
          <div className="library-view-toggle" aria-label="Collection layout">
            <button
              className="library-view-button"
              aria-label="List view"
              aria-pressed={view === 'list'}
              onClick={() => setView('list')}
            >
              <Icon icon={ListBullets} size={19} />
            </button>
            <button
              className="library-view-button"
              aria-label="Grid view"
              aria-pressed={view === 'grid'}
              onClick={() => setView('grid')}
            >
              <Icon icon={SquaresFour} size={19} />
            </button>
          </div>
        </div>
