/* eslint-disable */
// @ts-nocheck
      <div className="friends-tabs" role="group" aria-label="Friends sections">
        <button
          type="button"
          aria-pressed={activeTab === 'friends'}
          className={`friends-tab ${activeTab === 'friends' ? 'friends-tab-active' : ''}`}
          onClick={() => setActiveTab('friends')}
        >
          Circle <span>{friends.length}</span>
        </button>
        <button
          type="button"
          aria-pressed={activeTab === 'requests'}
          className={`friends-tab ${activeTab === 'requests' ? 'friends-tab-active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          Requests
          {incomingRequests.length > 0 && (
            <span className="badge-count">{incomingRequests.length}</span>
          )}
        </button>
      </div>
