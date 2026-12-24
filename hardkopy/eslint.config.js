/* The lint half of check. It enforces the one import rule that nothing else
   does: `..` never appears (rules.md, in website/doc/). Where this file and
   that doc differ, this file wins, because it is what actually fails.

   Not in the authoring loop by design: it runs via `npm run lint` or
   `npm run check`, so a slow tool never sits between an edit and a page. */
import importPlugin from 'eslint-plugin-import';
import tsParser from '@typescript-eslint/parser';

/* "`..` never appears" as literal string patterns. The plugin rule below only
   reports imports its resolver can resolve (extensionless .ts refs resolve as
   nothing to its node resolver and get silently skipped), so this closes that
   hole at the string level. */
const parentImportPatterns = [
  {
    group: ['..', '../**', '**/..', '**/../**'],
    message: 'Imports are aliased or unit-local: `..` never appears (rules.md, in website/doc/).',
  },
];

export default [
  { ignores: ['**/out/'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: tsParser },
    plugins: { import: importPlugin },
    rules: {
      // imports are aliased or unit-local
      'import/no-relative-parent-imports': 'error',
      'no-restricted-imports': ['error', { patterns: parentImportPatterns }],
    },
  },
];
