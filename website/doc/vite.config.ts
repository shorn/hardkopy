import { defineConfig } from 'vite';
import { markdownPlugin } from 'hardkopy/tooling/markdown-plugin';

export default defineConfig({
  plugins: [markdownPlugin({ vocabulary: '#src/md-vocabulary.tsx' })],
});
