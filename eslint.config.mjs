// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';
import prettier from 'eslint-config-prettier/flat';

export default tseslint.config(
  {
    ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'blob-report/'],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // TypeScript rules that need type information
  {
    files: ['**/*.ts'],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // A Playwright call without `await` runs out of order and makes tests flaky
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },

  // Playwright rules for test files
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Fails the lint if test.only / test.skip are left in by accident
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': 'warn',
      // Tests check through page objects, e.g. expect(signInPage.errorMessage)
      'playwright/expect-expect': ['warn', { assertFunctionNames: ['expect'] }],
      // Prefer `expect(locator).toBeVisible()` over `expect(await locator.isVisible())`
      'playwright/prefer-web-first-assertions': 'error',
      // Off on purpose: the course asks for `if` inside data-driven tests (login.spec.ts).
      // In real projects these rules are worth keeping: branch on test data, not on page state.
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-conditional-expect': 'off',
      // console.log is fine while learning, but should not stay in finished tests
      'no-console': 'warn',
    },
  },

  // Last: turns off ESLint rules that clash with Prettier, which owns formatting
  prettier,
);
