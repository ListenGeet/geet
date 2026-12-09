import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();
export default withMDX({ transpilePackages: ['fumadocs-ui'] });
