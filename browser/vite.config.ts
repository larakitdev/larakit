import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

// The same setup as an application that `npx larakit install --local` made.
export default defineConfig({
  resolve: { preserveSymlinks: true },
  plugins: [laravel({ input: 'resources/js/app.tsx', detectTls: false }), inertia(), react(), tailwindcss()],
});
