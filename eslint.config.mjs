import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/.next/**',
      '**/.next-audit/**',
      '**/node_modules/**',
      '**/coverage/**',
      'web/public/**',
      'next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
  {
    files: ['web/src/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@geet/api', message: 'Apps must communicate through API contracts.' },
            { name: '@geet/worker', message: 'Apps must communicate through API contracts.' },
          ],
          patterns: [
            {
              group: ['@geet/shared/server', '@geet/shared/server/**'],
              message: 'Browser code may import only the browser-safe @geet/shared entry point.',
            },
            {
              group: ['../api/**', '../../api/**', '../worker/**', '../../worker/**'],
              message: 'Apps must not import another app directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['api/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@geet/web', message: 'Apps must communicate through API contracts.' },
            { name: '@geet/worker', message: 'Apps must communicate through API contracts.' },
          ],
          patterns: [
            {
              group: ['../web/**', '../../web/**', '../worker/**', '../../worker/**'],
              message: 'Apps must not import another app directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['worker/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@geet/api', message: 'Worker and API communicate over authenticated HTTP.' },
            { name: '@geet/web', message: 'Apps must communicate through API contracts.' },
          ],
          patterns: [
            {
              group: ['../api/**', '../../api/**', '../web/**', '../../web/**'],
              message: 'Worker must not import API or web implementation code.',
            },
          ],
        },
      ],
    },
  },
);
