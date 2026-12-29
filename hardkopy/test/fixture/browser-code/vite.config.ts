/* Without this plugin Vite reloads the page for an edit to a component, and what dev has to do
   about a component that links to a page couldn't be tested. */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
