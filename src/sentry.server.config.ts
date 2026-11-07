import * as Sentry from '@sentry/nextjs';
import { sentryCommon, scrubEvent } from '@/lib/sentry';
import { setErrorReporter } from '@/lib/logger';

Sentry.init({ ...sentryCommon(), beforeSend: (event) => scrubEvent(event) });

// Every logger.error(...) becomes a Sentry event, so handled failures are visible too.
setErrorReporter((msg, err, fields) => {
  const extra = { ...fields, msg };
  if (err instanceof Error) Sentry.captureException(err, { extra });
  else Sentry.captureMessage(err === undefined ? msg : `${msg}: ${String(err)}`, { level: 'error', extra });
});
