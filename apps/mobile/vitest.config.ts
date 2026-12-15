import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Pure-logic tests only (no React Native imports): api client, urls, i18n, and jam sync.
export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] },
});
