// Import with `import * as Sentry from "@sentry/node"` if you are using ESM
import Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

Sentry.init({
  dsn: 'https://1f430e4fa63c09c78a37defcd64fc2c9@o4507295080054784.ingest.de.sentry.io/4507295164334160',
  integrations: [nodeProfilingIntegration()],
  // Performance Monitoring
  tracesSampleRate: 1.0, //  Capture 100% of the transactions

  // Set sampling rate for profiling - this is relative to tracesSampleRate
  profilesSampleRate: 1.0,
});
