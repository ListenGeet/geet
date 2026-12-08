import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export const sharedEslintConfig = [
  {
    ignores: [
      '**/.next/**',
      '**/.next-audit/**',
      '**/node_modules/**',
      '**/coverage/**',
      'apps/web/public/**',
      'next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] },
  },
];
