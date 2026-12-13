/* eslint-disable */
// @ts-nocheck
          <div className="admin-meters">
            <Meter label="Storage" used={overview.storage.used} cap={overview.storage.cap} />
            <Meter
              label="Download egress this month"
              used={overview.egress.used}
              cap={overview.egress.cap}
              suffix="estimated, from file sizes"
            />
            <div>
              <strong>Ask Geet today</strong>
              <span>
                {fmt(overview.assistant.today)} messages Â· {overview.assistant.limitPerUser} per
                person
              </span>
            </div>
            <div>
              <strong>Storage provider</strong>
              <span>
                {overview.provider} Â· {overview.bucket}
              </span>
            </div>
          </div>
