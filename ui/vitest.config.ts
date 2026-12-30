import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // ui/packages are TypeScript source that an application links to; here @larakit/react finds its core the same way.
  resolve: { alias: { '@larakit/core': fileURLToPath(new URL('./packages/core/src/index.ts', import.meta.url)) } },
  test: {
    environment: 'jsdom',
    // contrast.test.ts reads theme.css as text; Vitest empties a stylesheet that is not listed here.
    css: { include: /theme\.css/ },
  },
});
