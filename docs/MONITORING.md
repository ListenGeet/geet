# Monitoring and alerts

Three signals, each with an owner who gets the alert. Free tiers are enough to launch.

## 1. Errors: Sentry

Code is wired (`src/sentry.*.config.ts`, `src/instrumentation*.ts`). It stays **off** until a DSN is set.

1. Create a Sentry project (platform: Next.js). Copy the DSN.
2. Vercel > Environment Variables: `NEXT_PUBLIC_SENTRY_DSN` (Production, Preview). For readable stack traces also add `SENTRY_AUTH_TOKEN` (org token with `project:releases` and `org:read`), `SENTRY_ORG`, `SENTRY_PROJECT` (build-time).
3. Sentry > Alerts > create an **issue alert**: "A new issue is created" and "issue regresses" → email to the team mailbox (add the WhatsApp/Slack integration if you use it).
4. Sentry > Settings > Security & Privacy: turn on **Prevent storing of IP addresses** and **Data scrubber**. The app already removes users, cookies, headers, request bodies and query strings before sending.
5. After the first deploy with the DSN, set `CSP_ENFORCE` only once Sentry shows no CSP violation reports for a week.

Events carry `release` = the Vercel commit SHA and `environment` = `production`, `preview` or `staging`.

**Test that the alert fires** (do this on staging first, then production):

```bash
curl -i -H "Authorization: Bearer $CRON_SECRET" https://<host>/api/sentry-test
```

Expect HTTP 500, a new issue "Sentry test error …" within a minute, and the alert e-mail. Resolve the issue afterwards.

Every `logger.error(...)` in server code is also sent to Sentry, so handled failures show up there too.

## 2. Uptime: Better Stack or UptimeRobot

Create two 1-minute monitors, alert by e-mail and WhatsApp/phone to two people:

| URL                                 | Expect                                           |
| ----------------------------------- | ------------------------------------------------ |
| `https://listengeet.com/api/health` | HTTP 200 (503 means database or storage is down) |
| `https://listengeet.com/`           | HTTP 200                                         |

Add the same pair for staging with a 5-minute interval. Publish a status page only if you want one.

## 3. Logs and cost

- Vercel > Settings > Log Drains → Axiom or Better Stack (Pro plan feature; until then use Vercel's runtime logs, which are JSON with `route`, `uid`, `requestId`).
- Set a Vercel spend limit, Supabase usage alerts and B2 caps (see `docs/RUNBOOK.md`).
- The `keepalive` GitHub workflow fails (and e-mails you) if the site or database is unreachable at 04:23 UTC; GitHub pauses scheduled workflows after 60 days without repository activity, so push something or run it manually now and then.
