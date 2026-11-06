/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['ffmpeg-static', 'music-metadata'],
  outputFileTracingIncludes: {
    '/api/upload/complete': ['./node_modules/ffmpeg-static/ffmpeg'],
    '/api/playlists/[id]/cover': ['./node_modules/ffmpeg-static/ffmpeg'],
  },
  async headers() {
    return [
      // Unhashed static files change rarely: let browsers and the CDN keep them for a week instead of revalidating every visit.
      {
        source: '/:dir(illustrations|icons|brand|og|audio)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
      },
      // Hardening that cannot affect the app: no framing by other sites, no MIME sniffing, popups (Google sign-in) keep working.
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};
export default nextConfig;
