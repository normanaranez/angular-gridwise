// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import { copiedFiles } from './scripts/drift-paths.mjs';

export default defineConfig([
  // The publish copy of dist/datagrid (scripts/stage-publish.mjs); `projects/datagrid/**/*.ts` would lint its .d.ts.
  { ignores: ['projects/datagrid/dist/**'] },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'gw',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'gw',
          style: 'kebab-case',
        },
      ],
    },
  },
  {
    // Files kept in step with React (scripts/core-drift.json) keep React's style, so they still
    // diff cleanly: React lints with oxlint's defaults, not typescript-eslint's stylistic rules.
    files: copiedFiles(),
    rules: {
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      // React matches no-break spaces with literal characters in regexes (parse.ts).
      'no-irregular-whitespace': ['error', { skipRegExps: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
]);
