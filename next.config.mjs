/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['ffmpeg-static', 'music-metadata'],
  outputFileTracingIncludes: {
    '/api/upload/complete': ['./node_modules/ffmpeg-static/ffmpeg'],
    '/api/playlists/[id]/cover': ['./node_modules/ffmpeg-static/ffmpeg'],
  },
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};
export default nextConfig;
