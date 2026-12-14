import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();
export default withMDX({
  transpilePackages: ['fumadocs-ui'],
  async redirects() {
    return [
      { source: '/docs/getting-started', destination: '/', permanent: true },
      { source: '/docs/getting-started.md', destination: '/index.md', permanent: true },
      { source: '/docs/index.md', destination: '/index.md', permanent: true },
      { source: '/getting-started.md', destination: '/index.md', permanent: true },
      { source: '/docs', destination: '/', permanent: true },
      { source: '/docs/:path*', destination: '/:path*', permanent: true },
      { source: '/help/faq', destination: '/faq', permanent: true },
      { source: '/help/troubleshooting', destination: '/troubleshooting', permanent: true },
      { source: '/help', destination: '/faq', permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/:path*.md',
        destination: '/llms.mdx/:path*.md',
      },
    ];
  },
});
