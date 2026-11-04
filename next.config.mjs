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
      { source: '/:dir(illustrations|icons|brand|og|audio)/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};
export default nextConfig;
