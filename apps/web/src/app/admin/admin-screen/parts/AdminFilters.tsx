/* eslint-disable */
// @ts-nocheck
            <div className="admin-filters">
              <select
                aria-label="Filter reports by status"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?status=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="open">Open</option>
                <option value="dismissed">Dismissed</option>
                <option value="removed">Removed</option>
              </select>
              <select
                aria-label="Filter reports by kind"
                onChange={(event) => {
                  void api<{ items: Report[] }>(`/api/admin/reports?kind=${event.target.value}`)
                    .then(setData)
                    .catch((cause) => setError(String(cause)));
                }}
              >
                <option value="">All kinds</option>
                <option value="song">Song report</option>
                <option value="copyright">Copyright</option>
              </select>
            </div>
