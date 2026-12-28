/* The bootstrap wiring write mode needs; root-relative specifier as in the
   prose fixture (imports maps are package-scoped). */
import { defineConfig } from 'vite';
import { markdownPlugin } from '#hardkopy/tooling/markdown-plugin.ts';

export default defineConfig({
  plugins: [markdownPlugin({ vocabulary: '/src/md-vocabulary.tsx' })],
});
