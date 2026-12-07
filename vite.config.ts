import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' = relativní cesty, build funguje na GitHub Pages v libovolné podsložce
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
