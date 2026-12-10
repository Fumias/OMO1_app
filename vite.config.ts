import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Bezpečnostní hlavičky přes <meta> – GitHub Pages neumožňuje nastavit HTTP hlavičky.
 * Jen pro produkční build (dev server Vite potřebuje inline skripty pro HMR).
 * Pozn.: frame-ancestors nelze nastavit přes <meta>, viz README (zbytková rizika).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org", // dlaždice mapy OpenStreetMap
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  'upgrade-insecure-requests',
].join('; ');

function bezpecnostniHlavicky(): Plugin {
  return {
    name: 'bezpecnostni-hlavicky',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
      ];
    },
  };
}

// base './' = relativní cesty, build funguje na GitHub Pages v libovolné podsložce
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), bezpecnostniHlavicky()],
  build: { sourcemap: false, chunkSizeWarningLimit: 700 }, // Leaflet zvětší bundle (~160 kB gzip celkem)
});
