import * as Sentry from '@sentry/nextjs';
import { sentryCommon, scrubEvent } from '@/lib/sentry';

Sentry.init({ ...sentryCommon(), beforeSend: (event) => scrubEvent(event) });
