// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'supabase/.temp/*'],
  },
  {
    // Edge Functions run on Deno; remote URL imports and Deno globals are expected.
    files: ['supabase/functions/**/*.ts'],
    rules: {
      'import/no-unresolved': 'off',
    },
    languageOptions: {
      globals: { Deno: 'readonly' },
    },
  },
]);
