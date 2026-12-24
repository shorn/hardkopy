/* The bootstrap plugin this site needs and the minimal fixture does not:
   without it a dev edit to a React island falls through to a full page reload,
   and "island edits hot-reload in place" is exactly what the dev family
   observes here. Vite's own JSX transform handles the build either way
   (design/site-anatomy.md on what the React plugin buys). */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
