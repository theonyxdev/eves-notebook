import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Relative base + hash routing: the same build works on GitHub Pages under /<repo>/ and anywhere else.
export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    // Set by the Pages workflow; the footer shows a "code on GitHub" link only when it is known.
    __REPO_URL__: JSON.stringify(process.env.REPO_URL ?? ''),
  },
  test: { environment: 'node' },
});
