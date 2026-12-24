/* The import rules that nothing else enforces. Why each exists is in
   src/page/design/rules/rules.md. */
import tsParser from '@typescript-eslint/parser';

const parentImport = {
  group: ['..', '../**', '**/..', '**/../**'],
  message: 'Imports are aliased (#src/…) or unit-local (./…): `..` never appears.',
};

const toolingImport = {
  group: ['hardkopy/tooling/*'],
  message: 'src/ never imports tooling, because tooling is what runs src/.',
};

const banImport = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns }],
});

export default [
  { ignores: ['out/'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: tsParser },
    rules: banImport(parentImport),
  },
  // This replaces the rule above for src/, so it has to repeat its pattern.
  { files: ['src/**'], rules: banImport(parentImport, toolingImport) },
];
