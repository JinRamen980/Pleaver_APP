// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'ios/*', 'android/*'],
  },
  {
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    rules: {
      'import/no-named-as-default-member': 'off',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
          pathGroups: [
            { pattern: '{react,react-native}', group: 'builtin', position: 'before' },
            { pattern: '@/**', group: 'internal' },
          ],
          pathGroupsExcludedImportTypes: ['react', 'react-native'],
          'newlines-between': 'never',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      // FSD: 슬라이스 밖에서는 Public API(index.ts)로만 import
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/*/*/*', '!@/shared/*/*'],
              message:
                '슬라이스는 Public API(index.ts)로만 import 해주세요. 예: @/entities/message',
            },
          ],
        },
      ],
    },
  },
  {
    // 하네스 CLI 스크립트는 결과를 표준 출력으로 내보내야 한다
    files: ['.claude/**/*.mjs'],
    rules: {
      'no-console': 'off',
    },
  },
]);
