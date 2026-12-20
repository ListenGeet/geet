import type { NextConfig } from 'next';
import { apiEnv, apiSecurityHeaders, assertEnv } from '@geet/shared/server';

// Fails the build when REQUIRE_ENV=1 and a required variable is missing.
assertEnv('api', apiEnv, process.env);

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@geet/shared'],
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp',
        },
        {
          source: '/mcp',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp',
        },
        {
          source: '/.well-known/oauth-protected-resource',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/resource-metadata',
        },
        {
          source: '/.well-known/oauth-protected-resource/mcp',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/resource-metadata',
        },
        {
          source: '/.well-known/oauth-authorization-server',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/server-metadata',
        },
        {
          source: '/register',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/register',
        },
        {
          source: '/authorize',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/authorize',
        },
        {
          source: '/token',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/token',
        },
        {
          source: '/revoke',
          has: [{ type: 'host', value: 'mcp.listengeet.com' }],
          destination: '/api/mcp-oauth/revoke',
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [...apiSecurityHeaders(), { key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ];
  },
};

export default config;
