import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Only the desktop shell may touch Electron and Steam (spec 0165). */
const SHELL_ONLY = {
  regex: '^(electron|steamworks-ffi-node)(/|$)',
  message: 'only electron/ may import this',
};

export default tseslint.config(
  { ignores: ['dist', 'dist-electron', 'release', 'node_modules', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    ignores: ['electron/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [SHELL_ONLY] }] },
  },
  {
    // What the game keeps goes through the platform's store (spec 0165). The testing area's match model is a dev file.
    files: ['src/ui/**/*.ts', 'src/ui/**/*.tsx', 'src/audio/**/*.ts', 'src/render3d/**/*.ts'],
    ignores: ['src/ui/testingFiles.ts'],
    rules: {
      'no-restricted-globals': ['error', { name: 'localStorage', message: 'use getPlatform().store' }],
    },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
  {
    files: ['src/ui/**/*.tsx', 'src/ui/**/*.ts'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // The core must stay pure: no browser, no rendering, no clock, no Math.random.
    files: ['src/core/**/*.ts'],
    languageOptions: { globals: {} },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            SHELL_ONLY,
            {
              group: ['react', 'react-dom', 'react/*', 'zustand', 'three', 'three/*'],
              message: 'core must stay headless',
            },
            {
              group: ['**/ui/**', '**/render3d/**', '**/platform/**', '**/content/**'],
              message: 'core may not depend on outer layers',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'localStorage',
        'performance',
        'navigator',
        'Date',
        'setTimeout',
        'setInterval',
        'requestAnimationFrame',
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'use the seeded Rng' },
        { object: 'Math', property: 'pow', message: 'not bit-exact across engines; multiply' },
        { object: 'Math', property: 'exp', message: 'not bit-exact across engines' },
        { object: 'Math', property: 'sin', message: 'not bit-exact across engines' },
        { object: 'Math', property: 'cos', message: 'not bit-exact across engines' },
        { object: 'Date', property: 'now', message: 'core never reads the clock' },
      ],
    },
  },
  prettier,
);
