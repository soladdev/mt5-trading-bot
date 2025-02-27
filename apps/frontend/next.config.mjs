/** @type {import('next').NextConfig} */
import { withSentryConfig } from '@sentry/nextjs';

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'r2.hsingh.site',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'images.hsingh.site',
        port: '',
      },
    ],
  },
};


// Make sure adding Sentry options is the last code to run before exporting
export default withSentryConfig(nextConfig, {
  org: "redergo",
  project: "teddies-nextjs",

  // An auth token is required for uploading source maps.
  authToken: process.env.SENTRY_AUTH_TOKEN,

  silent: true, // Can be used to suppress logs
});
