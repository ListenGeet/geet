import type { NextConfig } from 'next';
import { adminEnv, adminSecurityHeaders, assertEnv } from '@geet/shared/server';

// Fails the build when REQUIRE_ENV=1 and a required variable is missing (docs/12).
assertEnv('admin', adminEnv, process.env);

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');
const origin = (url: string | undefined) => (url ? new URL(url).origin : undefined);

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@geet/shared'],
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: adminSecurityHeaders({
          dev: process.env.NODE_ENV !== 'production',
          apiOrigin: origin(apiUrl),
          mediaOrigin: origin(process.env.NEXT_PUBLIC_MEDIA_URL),
        }),
      },
    ];
  },
  // On localhost the API client calls same-origin /api, as in the web app.
  async rewrites() {
    return apiUrl ? [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }] : [];
  },
};

export default config;
