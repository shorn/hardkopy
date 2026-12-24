/* The bootstrap wiring write mode needs: the plugin that makes `.md` files
   importable, bound to this site's md-vocabulary module.

   The specifier is root-relative rather than the `#src/*` alias a real site
   uses: imports maps are package-scoped, so inside a fixture `#src/*` would
   resolve to the enclosing article site's src/, not this one's. */
import { defineConfig } from 'vite';
import { markdownPlugin } from '#hardkopy/tooling/markdown-plugin.ts';

export default defineConfig({
  plugins: [markdownPlugin({ vocabulary: '/src/md-vocabulary.tsx' })],
});
