/* eslint-disable */
// @ts-nocheck
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td>{campaign.subject}</td>
                <td>{new Date(campaign.scheduled_for ?? campaign.created_at).toLocaleString()}</td>
                <td>{campaign.status}</td>
                <td>
                  {campaign.status === 'scheduled' ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      onClick={() =>
                        void api('/api/admin/emails', {
                          method: 'DELETE',
                          body: { id: campaign.id },
                        })
                          .then(reload)
                          .catch((cause) => setError(String(cause)))
                      }
                    >
                      Cancel send
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
