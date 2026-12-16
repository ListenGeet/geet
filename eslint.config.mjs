import tseslint from 'typescript-eslint';
import { sharedEslintConfig } from './packages/config/eslint.base.mjs';

export default tseslint.config(
  ...sharedEslintConfig,
  {
    files: ['apps/web/src/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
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
              group: ['**/api/**', '**/worker/**'],
              message: 'Apps must not import another app directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/admin/src/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: '@geet/web', message: 'Apps must communicate through API contracts.' },
            { name: '@geet/api', message: 'Apps must communicate through API contracts.' },
            { name: '@geet/worker', message: 'Apps must communicate through API contracts.' },
          ],
          patterns: [
            {
              group: ['@geet/shared/server', '@geet/shared/server/**'],
              message: 'Browser code may import only the browser-safe @geet/shared entry point.',
            },
            {
              group: ['**/web/**', '**/api/**', '**/worker/**'],
              message: 'Apps must not import another app directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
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
              group: ['**/web/**', '**/worker/**'],
              message: 'Apps must not import another app directly.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/worker/**/*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}'],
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
              group: ['**/api/**', '**/web/**'],
              message: 'Worker must not import API or web implementation code.',
            },
          ],
        },
      ],
    },
  },
);
